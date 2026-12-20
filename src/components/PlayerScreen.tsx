import { useEffect, useMemo, useRef, useState } from 'react';
import { getBreathingPattern } from '../lib/breathing';
import { getSharedAudioEngine, getSharedVoiceGuide } from '../lib/sessionMedia';
import { buildScheduledTimeline, getActiveCueAtTime } from '../lib/timeline';
import type { VoiceOption } from '../lib/voiceGuide';
import { ScreenWakeLock } from '../lib/wakeLock';
import type {
  BreathingPatternId,
  BreathPhrase,
  CheckInTag,
  DurationMinutes,
  PrayerSession,
  ScriptureAnchor,
} from '../types/prayer';
import { BreathingRing } from './BreathingRing';
import { GroundingDrawer } from './GroundingDrawer';
import { SessionOptionsSheet } from './SessionOptionsSheet';

export interface BreathPhraseOption {
  id: string;
  label: string;
  phrase: BreathPhrase;
  scripture: ScriptureAnchor;
}

interface PlayerScreenProps {
  session: PrayerSession;
  trackShortTitle?: string;
  breathPhraseChoices?: BreathPhraseOption[];
  chosenBreathPhraseId?: string;
  initialDurationMin: DurationMinutes;
  /** True when playback was already started synchronously inside the card's click handler (iOS safe) */
  prestartedInGesture?: boolean;
  prestartedSpokenCueIndex?: number | null;
  ambientVolume: number;
  openEyesMode: boolean;
  voiceGuideEnabled: boolean;
  breathingPattern: BreathingPatternId;
  savedReflection: string;
  savedCheckIn?: CheckInTag;
  backLabel: string;
  onBack: () => void;
  onChangeDuration: (minutes: DurationMinutes) => void;
  onChangeAmbientVolume: (volume: number) => void;
  onToggleOpenEyesMode: (enabled: boolean) => void;
  onToggleVoiceGuide: (enabled: boolean) => void;
  onChangeBreathingPattern: (pattern: BreathingPatternId) => void;
  onSelectBreathPhrase?: (id: string) => void;
  onCompleteSession: (sessionId: string) => void;
  onSaveReflection: (sessionId: string, note: string) => void;
  onSaveCheckIn: (sessionId: string, tag: CheckInTag) => void;
}

type PlayerPhase = 'settle' | 'sit' | 'respond';

const PHASE_STEPS: { id: PlayerPhase; label: string }[] = [
  { id: 'settle', label: 'Settle' },
  { id: 'sit', label: 'Sit' },
  { id: 'respond', label: 'Respond' },
];

const CHECK_IN_OPTIONS: { id: CheckInTag; label: string }[] = [
  { id: 'peace', label: 'Peace' },
  { id: 'presence', label: 'Presence' },
  { id: 'connection', label: 'Connection' },
];

export function PlayerScreen({
  session,
  trackShortTitle,
  breathPhraseChoices = [],
  chosenBreathPhraseId,
  initialDurationMin,
  prestartedInGesture = false,
  prestartedSpokenCueIndex = null,
  ambientVolume,
  openEyesMode,
  voiceGuideEnabled,
  breathingPattern,
  savedReflection,
  savedCheckIn,
  backLabel,
  onBack,
  onChangeDuration,
  onChangeAmbientVolume,
  onToggleOpenEyesMode,
  onToggleVoiceGuide,
  onChangeBreathingPattern,
  onSelectBreathPhrase,
  onCompleteSession,
  onSaveReflection,
  onSaveCheckIn,
}: PlayerScreenProps) {
  const [durationMin, setDurationMin] = useState<DurationMinutes>(initialDurationMin);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(prestartedInGesture);
  const [isResponding, setIsResponding] = useState(false);
  const [showWriteBox, setShowWriteBox] = useState(Boolean(savedReflection));
  const [prayerText, setPrayerText] = useState(savedReflection);
  const [prayerOffered, setPrayerOffered] = useState(false);
  const [selectedCheckIn, setSelectedCheckIn] = useState<CheckInTag | undefined>(savedCheckIn);
  const [showGrounding, setShowGrounding] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [voiceOptions, setVoiceOptions] = useState<VoiceOption[]>([]);
  const [selectedVoiceName, setSelectedVoiceName] = useState('');
  // Shown when a phone call or Siri interrupted the sound and it could not restart on its own
  const [interruptedNotice, setInterruptedNotice] = useState(false);

  const audioRef = useRef(getSharedAudioEngine());
  const voiceRef = useRef(getSharedVoiceGuide());
  const wakeLockRef = useRef<ScreenWakeLock | null>(null);
  // Bells already rung or scheduled on the audio clock, by cue index
  const bellsRungRef = useRef<Set<number>>(new Set());
  // Bells scheduled but maybe not yet sounded: cue index -> cancel (true if stopped in time)
  const pendingBellsRef = useRef<Map<number, () => boolean>>(new Map());
  const elapsedRef = useRef(0);
  const spokenCueIndexRef = useRef<number | null>(
    prestartedInGesture ? prestartedSpokenCueIndex : null
  );
  const completedRef = useRef(false);

  // Focus targets, so keyboard and screen-reader users are never dropped when the screen changes
  const respondHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const playButtonRef = useRef<HTMLButtonElement | null>(null);
  const prayerBoxRef = useRef<HTMLTextAreaElement | null>(null);
  const amenReturnRef = useRef<HTMLButtonElement | null>(null);
  const focusPrayerBoxRef = useRef(false);
  const wasRespondingRef = useRef(isResponding);

  // Resolve chosen phrase & scripture on Breath Prayer Day 7 ("Your own phrase")
  const activePhraseChoice = useMemo(() => {
    if (!session.allowPhraseChoice || breathPhraseChoices.length === 0) return null;
    return (
      breathPhraseChoices.find((c) => c.id === chosenBreathPhraseId) ??
      breathPhraseChoices[0]
    );
  }, [session.allowPhraseChoice, breathPhraseChoices, chosenBreathPhraseId]);

  const effectiveScripture = activePhraseChoice?.scripture ?? session.scripture;
  const effectiveBreathPhrase = activePhraseChoice?.phrase ?? session.breathPhrase;

  const timeline = useMemo(
    () => buildScheduledTimeline(session.cues, durationMin),
    [session.cues, durationMin]
  );

  useEffect(() => {
    const audio = getSharedAudioEngine();
    const voice = getSharedVoiceGuide();
    const wakeLock = new ScreenWakeLock();

    audioRef.current = audio;
    voiceRef.current = voice;
    wakeLockRef.current = wakeLock;

    voice.setEnabled(voiceGuideEnabled);
    audio.setInterruptionListener(() => pauseForInterruptionRef.current());
    voice.setOnVoicesUpdated((options, activeName) => {
      setVoiceOptions(options);
      setSelectedVoiceName(activeName);
    });

    return () => {
      wakeLock.dispose();
      audio.setInterruptionListener(undefined);
      voice.setOnVoicesUpdated(undefined);
      voice.stop();
      audio.setDucked(false);
      audio.pauseHymn();
      wakeLockRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    audioRef.current.setHymnVolume(ambientVolume);
  }, [ambientVolume]);

  useEffect(() => {
    voiceRef.current.setEnabled(voiceGuideEnabled);
    if (!voiceGuideEnabled) {
      audioRef.current.setDucked(false);
    }
  }, [voiceGuideEnabled]);

  useEffect(() => {
    if (isPlaying && !isResponding) {
      wakeLockRef.current?.acquire();
    } else {
      wakeLockRef.current?.release();
    }
  }, [isPlaying, isResponding]);

  useEffect(() => {
    if (!isPlaying || isResponding) return;

    // While sound runs, follow the audio clock the bells and hymn use, so they stay together
    // and a phone call (which stops that clock) can't jump the session ahead. Only fall back
    // to the page clock when Web Audio itself is unavailable; if a context exists but is
    // suspended or interrupted, hold still until it recovers or pauses.
    let lastWall = performance.now();
    let lastAudio = audioRef.current.getClockTime();
    const intervalId = window.setInterval(() => {
      const wall = performance.now();
      const audioNow = audioRef.current.getClockTime();
      let deltaSec = 0;
      if (audioNow !== null) {
        deltaSec = lastAudio !== null ? Math.max(0, audioNow - lastAudio) : 0;
      } else if (!audioRef.current.hasAudioContext()) {
        deltaSec = Math.min(1, (wall - lastWall) / 1000);
      }
      lastWall = wall;
      lastAudio = audioNow;

      setElapsedSec((prev) => {
        const next = prev + deltaSec;
        if (next >= timeline.totalSec) {
          return timeline.totalSec;
        }
        return next;
      });
    }, 250);

    return () => window.clearInterval(intervalId);
  }, [isPlaying, isResponding, timeline.totalSec]);

  const activeCue = useMemo(
    () => getActiveCueAtTime(timeline.items, elapsedSec),
    [timeline.items, elapsedSec]
  );
  elapsedRef.current = elapsedSec;

  // When the session plays, schedule the bells still ahead on the audio clock, so they ring
  // on time even if the phone slows the page down. Pausing cancels the ones not yet rung.
  useEffect(() => {
    if (!isPlaying || isResponding) return;
    const audio = audioRef.current;
    const from = elapsedRef.current;
    for (const item of timeline.items) {
      if (item.cue.type !== 'bell' || bellsRungRef.current.has(item.index)) continue;
      const delaySec = item.startSec - from;
      if (delaySec <= 0) continue;
      const cancel = audio.scheduleChime(delaySec, Boolean(item.cue.soft));
      if (!cancel) continue;
      bellsRungRef.current.add(item.index);
      pendingBellsRef.current.set(item.index, cancel);
    }
    return () => {
      cancelPendingBells();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, isResponding, timeline]);

  /** Stops bells that have not sounded yet. Returns true if any was stopped. */
  function cancelPendingBells(): boolean {
    let cancelledAny = false;
    for (const [index, cancel] of pendingBellsRef.current) {
      if (cancel()) {
        bellsRungRef.current.delete(index);
        cancelledAny = true;
      }
    }
    pendingBellsRef.current.clear();
    return cancelledAny;
  }

  /**
   * Into Respond: one closing chime, unless the closing bell already rang (or is ringing).
   * A bell that was still to come is stopped, and the chime takes its place.
   */
  function ringIntoRespond(): void {
    const cancelledAny = cancelPendingBells();
    const noneRang = bellsRungRef.current.size === 0;
    if ((cancelledAny || noneRang) && !audioRef.current.isChimeSounding()) {
      audioRef.current.playChime(false);
    }
  }

  const phase: PlayerPhase = isResponding
    ? 'respond'
    : !activeCue || activeCue.index <= 1
      ? 'settle'
      : 'sit';

  const speakCueNow = (index: number, text: string, audioSrc: string | null) => {
    if (!voiceGuideEnabled) return;
    spokenCueIndexRef.current = index;
    voiceRef.current.speak(text, audioSrc, {
      onStart: () => audioRef.current.setDucked(true),
      onEnd: () => audioRef.current.setDucked(false),
    });
  };

  useEffect(() => {
    if (!isPlaying || !activeCue || isResponding) return;

    if (
      activeCue.cue.type === 'voice' &&
      spokenCueIndexRef.current !== activeCue.index
    ) {
      speakCueNow(activeCue.index, activeCue.cue.text, activeCue.cue.audioSrc);
    }

    if (activeCue.cue.type === 'bell') {
      audioRef.current.setDucked(false);
      // Normally already scheduled; ring now only if it was not (e.g. starting inside the bell)
      if (!bellsRungRef.current.has(activeCue.index)) {
        bellsRungRef.current.add(activeCue.index);
        audioRef.current.playChime(Boolean(activeCue.cue.soft));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, activeCue, voiceGuideEnabled, isResponding]);

  useEffect(() => {
    if (elapsedSec >= timeline.totalSec && !completedRef.current) {
      completedRef.current = true;
      setIsPlaying(false);
      setIsResponding(true);
      voiceRef.current.stop();
      audioRef.current.setDucked(false);
      audioRef.current.pauseHymn();
      ringIntoRespond();
      onCompleteSession(session.id);
    }
  }, [elapsedSec, timeline.totalSec, onCompleteSession, session.id]);

  // Into Respond: focus its heading. Back out (Meditate again): focus Play.
  useEffect(() => {
    if (wasRespondingRef.current === isResponding) return;
    wasRespondingRef.current = isResponding;
    if (isResponding) {
      respondHeadingRef.current?.focus();
    } else {
      playButtonRef.current?.focus({ preventScroll: true });
    }
  }, [isResponding]);

  useEffect(() => {
    if (showWriteBox && focusPrayerBoxRef.current) {
      focusPrayerBoxRef.current = false;
      prayerBoxRef.current?.focus();
    }
  }, [showWriteBox]);

  // "Offer prayer & rest" is replaced by a note once offered; keep focus on the way onward.
  useEffect(() => {
    if (prayerOffered) amenReturnRef.current?.focus({ preventScroll: true });
  }, [prayerOffered]);

  // A call or Siri interrupted the sound and it would not restart: pause gently and say so.
  const pauseForInterruptionRef = useRef<() => void>(() => {});
  pauseForInterruptionRef.current = () => {
    if (!isPlaying || isResponding) return;
    setIsPlaying(false);
    voiceRef.current.pause();
    audioRef.current.setDucked(false);
    audioRef.current.pauseHymn();
    setInterruptedNotice(true);
  };

  const handleTogglePlay = () => {
    setInterruptedNotice(false);
    if (isResponding) {
      completedRef.current = false;
      bellsRungRef.current = new Set();
      spokenCueIndexRef.current = null;
      setPrayerOffered(false);
      setElapsedSec(0);
      setIsResponding(false);
      setIsPlaying(true);
      audioRef.current.resetHymnPosition();
      audioRef.current.startHymn(ambientVolume);
      const firstCue = timeline.items[0];
      if (firstCue && firstCue.cue.type === 'voice') {
        speakCueNow(firstCue.index, firstCue.cue.text, firstCue.cue.audioSrc);
      } else if (voiceGuideEnabled) {
        voiceRef.current.unlockAudioInGesture();
      }
      return;
    }

    if (isPlaying) {
      setIsPlaying(false);
      voiceRef.current.pause();
      audioRef.current.setDucked(false);
      audioRef.current.pauseHymn();
    } else {
      setIsPlaying(true);
      audioRef.current.startHymn(ambientVolume);
      if (
        activeCue &&
        activeCue.cue.type === 'voice' &&
        spokenCueIndexRef.current !== activeCue.index
      ) {
        speakCueNow(activeCue.index, activeCue.cue.text, activeCue.cue.audioSrc);
      } else {
        if (voiceGuideEnabled) voiceRef.current.unlockAudioInGesture();
        // Finish whatever was interrupted, even if its words ran past their cue into the silence.
        voiceRef.current.resume();
      }
    }
  };

  const handleMoveToRespond = () => {
    setIsPlaying(false);
    setIsResponding(true);
    voiceRef.current.stop();
    audioRef.current.setDucked(false);
    audioRef.current.pauseHymn();
    ringIntoRespond();
  };

  const handleAmenAndRest = () => {
    if (!completedRef.current) {
      completedRef.current = true;
      onCompleteSession(session.id);
    }
    onBack();
  };

  const handleOfferWrittenPrayer = () => {
    if (!completedRef.current) {
      completedRef.current = true;
      onCompleteSession(session.id);
    }
    onSaveReflection(session.id, prayerText);
    setPrayerOffered(true);
  };

  const handleSelectDuration = (nextMin: DurationMinutes) => {
    if (nextMin === durationMin) return;
    const prevTotal = timeline.totalSec;
    const ratio = prevTotal > 0 ? Math.min(1, elapsedSec / prevTotal) : 0;
    const nextTimeline = buildScheduledTimeline(session.cues, nextMin);

    setDurationMin(nextMin);
    onChangeDuration(nextMin);

    if (isResponding) {
      completedRef.current = false;
      bellsRungRef.current = new Set();
      spokenCueIndexRef.current = null;
      setIsResponding(false);
      setElapsedSec(0);
    } else {
      setElapsedSec(Math.min(nextTimeline.totalSec - 1, ratio * nextTimeline.totalSec));
    }
  };

  const handleOpenGrounding = () => {
    if (isPlaying) {
      setIsPlaying(false);
      voiceRef.current.pause();
      audioRef.current.setDucked(false);
      audioRef.current.pauseHymn();
    }
    setShowGrounding(true);
  };

  const badgeText = session.badgeLabel
    ? session.badgeLabel
    : (session.category === 'foundation' || session.category === 'track') && session.dayNumber
      ? `${trackShortTitle ? `${trackShortTitle} · ` : ''}Day ${session.dayNumber}`
      : session.category === 'theme'
        ? 'Season'
        : '3-Minute Reset';

  const progressRatio =
    timeline.totalSec > 0 ? Math.min(1, elapsedSec / timeline.totalSec) : 0;
  const remainingSec = Math.max(0, Math.ceil(timeline.totalSec - elapsedSec));
  const patternDef = getBreathingPattern(breathingPattern);

  const captionText = !activeCue
    ? session.focus
    : activeCue.cue.type === 'voice'
      ? activeCue.cue.text
      : activeCue.cue.type === 'silence'
        ? phase === 'settle'
          ? 'Follow the slow rhythm and let your shoulders drop.'
          : effectiveBreathPhrase
            ? 'Breathe the phrase slowly with the ring.'
            : 'Linger quietly with God in the stillness.'
        : activeCue.cue.soft
          ? 'Halfway chime — return gently if your thoughts wandered.'
          : 'Listen to the closing chime.';

  const cueKind = !activeCue ? 'idle' : activeCue.cue.type;

  const hasStudioVoice = useMemo(
    () => session.cues.some((c) => c.type === 'voice' && Boolean(c.audioSrc)),
    [session.cues]
  );

  // Screen readers hear the captions only when the app's own voice isn't already saying them.
  const voiceIsSpeaking =
    voiceGuideEnabled && (hasStudioVoice || voiceRef.current.isSpeechSupported());
  const announcedCaption = isPlaying && !isResponding && !voiceIsSpeaking ? captionText : '';

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between px-6 pt-5 pb-7">
      {/* Persistent Calm Top Bar */}
      <header className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            voiceRef.current.stop();
            audioRef.current.pauseHymn();
            onBack();
          }}
          className="-ml-2 inline-flex min-h-[48px] min-w-[48px] items-center gap-1 rounded-xl px-2 text-sm font-medium text-charcoal transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
        >
          <svg
            className="h-5 w-5 text-stone-muted"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M12.78 14.78a.75.75 0 0 1-1.06 0l-4.25-4.25a.75.75 0 0 1 0-1.06l4.25-4.25a.75.75 0 1 1 1.06 1.06L9.06 10l3.72 3.72a.75.75 0 0 1 0 1.06Z"
              clipRule="evenodd"
            />
          </svg>
          {backLabel}
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleOpenGrounding}
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl px-3 text-xs font-medium text-stone-muted transition-colors hover:bg-surface hover:text-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
          >
            Ground
          </button>
          {!isResponding && (
            <button
              type="button"
              onClick={() => setShowOptions(true)}
              aria-label="Session options"
              className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl text-stone-muted transition-colors hover:bg-surface hover:text-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
            >
              <svg
                className="h-5 w-5"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M3.5 6h13M3.5 10h13M3.5 14h13" />
                <circle cx="7.5" cy="6" r="1.5" fill="currentColor" />
                <circle cx="13" cy="10" r="1.5" fill="currentColor" />
                <circle cx="8.5" cy="14" r="1.5" fill="currentColor" />
              </svg>
            </button>
          )}
        </div>
      </header>

      {/* Subtle 3-Phase Indicator: Settle -> Sit -> Respond */}
      <div className="mt-1 flex flex-col items-center text-center">
        <ol
          aria-label="Steps"
          className="flex items-center text-[11px] tracking-widest uppercase text-stone-muted"
        >
          {PHASE_STEPS.map((step, idx) => {
            const current = phase === step.id;
            return (
              <li
                key={step.id}
                aria-current={current ? 'step' : undefined}
                className="flex items-center"
              >
                {idx > 0 && (
                  <span className="mx-2 text-border-warm" aria-hidden="true">
                    ·
                  </span>
                )}
                {current && (
                  <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-sage" aria-hidden="true" />
                )}
                <span className={current ? 'font-bold text-sage' : 'font-medium'}>{step.label}</span>
              </li>
            );
          })}
        </ol>

        <h1 className="mt-2 font-serif text-2xl leading-snug font-normal text-charcoal">
          {session.title}
        </h1>
        <p className="mt-0.5 text-xs font-medium text-stone-muted">
          {badgeText} · {effectiveScripture.reference}
        </p>
      </div>

      {/* Breath Prayer Day 7 phrase selector (shown calmly before/while settling) */}
      {session.allowPhraseChoice && breathPhraseChoices.length > 0 && !isResponding && (
        <div className="mt-3">
          <label htmlFor="breath-phrase-pick" className="sr-only">
            Choose your breath phrase from this week
          </label>
          <select
            id="breath-phrase-pick"
            value={activePhraseChoice?.id ?? breathPhraseChoices[0].id}
            onChange={(e) => onSelectBreathPhrase?.(e.target.value)}
            className="min-h-[48px] w-full rounded-xl border border-border-warm bg-card px-3.5 text-xs font-medium text-charcoal focus:border-sage focus:outline-2 focus:outline-offset-0 focus:outline-sage"
          >
            {breathPhraseChoices.map((choice) => (
              <option key={choice.id} value={choice.id}>
                {choice.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Phase-Focused Center Stage */}
      {phase === 'settle' && (
        <section className="my-5 flex flex-col items-center text-center">
          <BreathingRing
            progress={progressRatio}
            elapsedSec={elapsedSec}
            remainingSec={remainingSec}
            isPlaying={isPlaying}
            isFinished={false}
            openEyesMode={openEyesMode}
            breathingPattern={breathingPattern}
            breathPhrase={effectiveBreathPhrase}
            cueKind={cueKind}
            size={204}
          />
          <div className="mt-5 flex min-h-[76px] max-w-sm items-center justify-center px-2">
            <p className="font-serif text-base leading-relaxed text-charcoal">
              {captionText}
            </p>
          </div>
        </section>
      )}

      {phase === 'sit' && (
        <section className="my-4 flex flex-col items-center text-center">
          {/* Scripture Card — supports single verse OR full Psalm 23 passage for Lectio Divina */}
          <blockquote
            className={`w-full rounded-2xl border border-border-warm bg-card px-5 py-4 text-center shadow-[0_1px_2px_rgba(35,34,32,0.03)] ${
              effectiveScripture.isPassage ? 'max-h-[210px] overflow-y-auto text-left' : ''
            }`}
          >
            <p
              className={`font-serif italic text-charcoal ${
                effectiveScripture.isPassage
                  ? 'text-[0.95rem] leading-relaxed'
                  : 'text-lg leading-relaxed'
              }`}
            >
              “{effectiveScripture.text}”
            </p>
            <footer className="mt-2 text-center text-xs font-semibold tracking-wider uppercase text-sage">
              {effectiveScripture.reference} · {effectiveScripture.translation}
            </footer>
          </blockquote>

          {/* Compact BreathingRing stays present for pacing, Breath Prayer phrases, and Open-Eyes anchor */}
          <div className="mt-4">
            <BreathingRing
              progress={progressRatio}
              elapsedSec={elapsedSec}
              remainingSec={remainingSec}
              isPlaying={isPlaying}
              isFinished={false}
              openEyesMode={openEyesMode}
              breathingPattern={breathingPattern}
              breathPhrase={effectiveBreathPhrase}
              cueKind={cueKind}
              size={140}
            />
          </div>

          <div className="mt-3 flex min-h-[56px] max-w-sm items-center justify-center px-2">
            <p className="font-serif text-sm leading-relaxed text-stone-muted">
              {captionText}
            </p>
          </div>
        </section>
      )}

      {phase === 'respond' && (
        <section className="my-5 space-y-5">
          <blockquote
            className={`rounded-2xl border border-border-warm bg-card px-5 py-4 text-center shadow-[0_1px_2px_rgba(35,34,32,0.03)] ${
              effectiveScripture.isPassage ? 'max-h-[168px] overflow-y-auto text-left' : ''
            }`}
          >
            <p className="font-serif text-base leading-relaxed italic text-charcoal">
              “{effectiveScripture.text}”
            </p>
            <footer className="mt-2 text-center text-xs font-semibold tracking-wider uppercase text-sage">
              {effectiveScripture.reference} · {effectiveScripture.translation}
            </footer>
          </blockquote>

          <div className="space-y-4 rounded-2xl border border-border-warm bg-card p-5">
            <div className="text-center">
              <h2
                ref={respondHeadingRef}
                tabIndex={-1}
                className="font-serif text-xl font-normal text-charcoal focus:outline-none"
              >
                Respond in quiet prayer
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-stone-muted">
                {session.closingPrayerPrompt}
              </p>
            </div>

            {!showWriteBox && (
              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleAmenAndRest}
                  className="flex min-h-[52px] w-full items-center justify-center rounded-xl bg-sage px-5 py-3 text-base font-medium text-white transition-colors hover:bg-sage-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
                >
                  Amen — rest here
                </button>
                <button
                  type="button"
                  onClick={() => {
                    focusPrayerBoxRef.current = true;
                    setShowWriteBox(true);
                  }}
                  className="flex min-h-[48px] w-full items-center justify-center rounded-xl border border-border-warm bg-paper px-4 py-2.5 text-sm font-medium text-charcoal transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
                >
                  Write a private line
                </button>
              </div>
            )}

            {showWriteBox && (
              <div className="space-y-4 pt-1">
                <div className="space-y-2.5">
                  <label htmlFor="closing-prayer" className="sr-only">
                    Write a private prayer line
                  </label>
                  <textarea
                    ref={prayerBoxRef}
                    id="closing-prayer"
                    rows={3}
                    maxLength={280}
                    value={prayerText}
                    onChange={(e) => {
                      setPrayerText(e.target.value);
                      setPrayerOffered(false);
                    }}
                    placeholder={session.closingPrayerStarter}
                    className="w-full resize-none rounded-xl border border-border-warm bg-paper px-3.5 py-3 font-serif text-base leading-relaxed text-charcoal placeholder:text-stone-muted/70 focus:border-sage focus:outline-2 focus:outline-offset-0 focus:outline-sage"
                  />

                  {prayerOffered ? (
                    <div className="rounded-xl bg-sage-soft px-3.5 py-2.5 text-center text-sm font-medium text-sage">
                      Prayer offered &amp; saved privately. You may rest now.
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleOfferWrittenPrayer}
                      className="flex min-h-[52px] w-full items-center justify-center rounded-xl bg-sage px-5 py-3 text-base font-medium text-white transition-colors hover:bg-sage-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
                    >
                      Offer prayer &amp; rest
                    </button>
                  )}
                </div>

                <div>
                  <p className="text-xs font-medium tracking-wider uppercase text-stone-muted">
                    What stood out? (optional)
                  </p>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {CHECK_IN_OPTIONS.map((opt) => {
                      const active = selectedCheckIn === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            setSelectedCheckIn(opt.id);
                            onSaveCheckIn(session.id, opt.id);
                          }}
                          className={`min-h-[48px] rounded-xl border text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage ${
                            active
                              ? 'border-sage bg-sage-soft text-charcoal'
                              : 'border-border-warm bg-paper text-stone-muted hover:text-charcoal'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  ref={amenReturnRef}
                  type="button"
                  onClick={handleAmenAndRest}
                  className={`flex min-h-[52px] w-full items-center justify-center rounded-xl px-5 py-3 text-base font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage ${
                    prayerOffered
                      ? 'bg-sage text-white hover:bg-sage-dark'
                      : 'border border-border-warm bg-paper text-charcoal hover:bg-surface'
                  }`}
                >
                  Amen — return to {backLabel}
                </button>
              </div>
            )}

            <div className="flex items-center justify-center pt-1">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="flex min-h-[48px] items-center justify-center rounded-xl px-4 text-xs font-medium text-stone-muted transition-colors hover:bg-surface hover:text-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
              >
                Meditate again
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Minimal Bottom Action Bar during Settle & Sit */}
      {!isResponding ? (
        <footer className="space-y-3">
          <div className="flex flex-col items-center">
            <button
              ref={playButtonRef}
              type="button"
              onClick={handleTogglePlay}
              aria-label={isPlaying ? 'Pause session' : 'Play session'}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-sage text-white shadow-sm transition-colors hover:bg-sage-dark focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sage"
            >
              {isPlaying ? (
                <svg className="h-7 w-7" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <rect x="6" y="5" width="4" height="14" rx="1" />
                  <rect x="14" y="5" width="4" height="14" rx="1" />
                </svg>
              ) : (
                <svg
                  className="ml-0.5 h-7 w-7"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M7.5 5.25a.75.75 0 0 1 1.13-.65l10.5 6.75a.75.75 0 0 1 0 1.3l-10.5 6.75a.75.75 0 0 1-1.13-.65V5.25Z" />
                </svg>
              )}
            </button>
            <p role="status" className={interruptedNotice ? 'mt-2 text-center text-sm text-stone-muted' : ''}>
              {interruptedNotice ? 'The sound was interrupted. Tap play to continue.' : ''}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs text-stone-muted">
            <button
              type="button"
              onClick={() => setShowOptions(true)}
              className="inline-flex min-h-[48px] items-center rounded-xl px-2 font-medium text-stone-muted transition-colors hover:bg-surface hover:text-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
            >
              {durationMin} min · {patternDef.shortLabel}
            </button>

            <button
              type="button"
              onClick={handleMoveToRespond}
              className="inline-flex min-h-[48px] items-center rounded-xl px-2 font-medium text-stone-muted transition-colors hover:bg-surface hover:text-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
            >
              Respond in prayer →
            </button>
          </div>
        </footer>
      ) : (
        <div aria-hidden="true" />
      )}

      {/* Polite announcements for screen readers (always on the page so changes are heard) */}
      <p className="sr-only" role="status">
        {prayerOffered ? 'Prayer offered and saved privately. You may rest now.' : ''}
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announcedCaption}
      </p>

      {showOptions && (
        <SessionOptionsSheet
          durationMin={durationMin}
          breathingPattern={breathingPattern}
          ambientVolume={ambientVolume}
          voiceGuideEnabled={voiceGuideEnabled}
          hasStudioVoice={hasStudioVoice}
          openEyesMode={openEyesMode}
          voiceOptions={voiceOptions}
          selectedVoiceName={selectedVoiceName}
          onChangeDuration={handleSelectDuration}
          onChangeBreathingPattern={onChangeBreathingPattern}
          onChangeAmbientVolume={onChangeAmbientVolume}
          onToggleVoiceGuide={onToggleVoiceGuide}
          onSelectVoice={(name) => {
            setSelectedVoiceName(name);
            voiceRef.current.setVoiceByName(name);
          }}
          onToggleOpenEyesMode={onToggleOpenEyesMode}
          onClose={() => setShowOptions(false)}
        />
      )}

      {showGrounding && <GroundingDrawer onClose={() => setShowGrounding(false)} />}
    </main>
  );
}
