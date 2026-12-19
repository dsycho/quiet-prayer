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
  trackDayCount?: number;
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

const CHECK_IN_OPTIONS: { id: CheckInTag; label: string }[] = [
  { id: 'peace', label: 'Peace' },
  { id: 'presence', label: 'Presence' },
  { id: 'connection', label: 'Connection' },
];

export function PlayerScreen({
  session,
  trackShortTitle,
  trackDayCount = 10,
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

  const audioRef = useRef(getSharedAudioEngine());
  const voiceRef = useRef(getSharedVoiceGuide());
  const wakeLockRef = useRef<ScreenWakeLock | null>(null);
  const bellRungIndexRef = useRef<number | null>(null);
  const spokenCueIndexRef = useRef<number | null>(
    prestartedInGesture ? prestartedSpokenCueIndex : null
  );
  const completedRef = useRef(false);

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
    voice.setOnVoicesUpdated((options, activeName) => {
      setVoiceOptions(options);
      setSelectedVoiceName(activeName);
    });

    return () => {
      wakeLock.dispose();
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

    let lastTime = performance.now();
    const intervalId = window.setInterval(() => {
      const now = performance.now();
      const deltaSec = (now - lastTime) / 1000;
      lastTime = now;

      setElapsedSec((prev) => {
        const next = prev + deltaSec;
        if (next >= timeline.totalSec) {
          return timeline.totalSec;
        }
        return next;
      });
    }, 100);

    return () => window.clearInterval(intervalId);
  }, [isPlaying, isResponding, timeline.totalSec]);

  const activeCue = useMemo(
    () => getActiveCueAtTime(timeline.items, elapsedSec),
    [timeline.items, elapsedSec]
  );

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

    if (
      activeCue.cue.type === 'bell' &&
      bellRungIndexRef.current !== activeCue.index
    ) {
      bellRungIndexRef.current = activeCue.index;
      audioRef.current.setDucked(false);
      audioRef.current.playChime(Boolean(activeCue.cue.soft));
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
      if (bellRungIndexRef.current === null) {
        audioRef.current.playChime(false);
      }
      onCompleteSession(session.id);
    }
  }, [elapsedSec, timeline.totalSec, onCompleteSession, session.id]);

  const handleTogglePlay = () => {
    if (isResponding) {
      completedRef.current = false;
      bellRungIndexRef.current = null;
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
      if (activeCue && activeCue.cue.type === 'voice') {
        if (spokenCueIndexRef.current === activeCue.index) {
          voiceRef.current.resume();
        } else {
          speakCueNow(activeCue.index, activeCue.cue.text, activeCue.cue.audioSrc);
        }
      }
    }
  };

  const handleMoveToRespond = () => {
    setIsPlaying(false);
    setIsResponding(true);
    voiceRef.current.stop();
    audioRef.current.setDucked(false);
    audioRef.current.pauseHymn();
    audioRef.current.playChime(false);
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
      bellRungIndexRef.current = null;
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
      ? `${trackShortTitle ? `${trackShortTitle} · ` : ''}Day ${session.dayNumber} of ${trackDayCount}`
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
        <p className="text-[11px] font-semibold tracking-widest uppercase text-stone-muted">
          <span className={phase === 'settle' ? 'text-sage' : ''}>Settle</span>
          <span className="mx-2 text-border-warm">·</span>
          <span className={phase === 'sit' ? 'text-sage' : ''}>Sit</span>
          <span className="mx-2 text-border-warm">·</span>
          <span className={phase === 'respond' ? 'text-sage' : ''}>Respond</span>
        </p>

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
          <div
            className="mt-5 flex min-h-[76px] max-w-sm items-center justify-center px-2"
            aria-live="polite"
          >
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

          <div
            className="mt-3 flex min-h-[56px] max-w-sm items-center justify-center px-2"
            aria-live="polite"
          >
            <p className="font-serif text-sm leading-relaxed text-stone-muted line-clamp-3">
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
              <h2 className="font-serif text-xl font-normal text-charcoal">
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
                  onClick={() => setShowWriteBox(true)}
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
          <div className="flex justify-center">
            <button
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

      {showOptions && (
        <SessionOptionsSheet
          durationMin={durationMin}
          breathingPattern={breathingPattern}
          ambientVolume={ambientVolume}
          voiceGuideEnabled={voiceGuideEnabled}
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
