import { useEffect, useMemo, useRef, useState } from 'react';
import { QuietAudioEngine } from '../lib/audioEngine';
import { BREATHING_PATTERNS } from '../lib/breathing';
import { buildScheduledTimeline, getActiveCueAtTime } from '../lib/timeline';
import { QuietVoiceGuide, type VoiceOption } from '../lib/voiceGuide';
import { ScreenWakeLock } from '../lib/wakeLock';
import type {
  BreathingPatternId,
  CheckInTag,
  DurationMinutes,
  PrayerSession,
} from '../types/prayer';
import { BreathingRing } from './BreathingRing';
import { GroundingDrawer } from './GroundingDrawer';

interface PlayerScreenProps {
  session: PrayerSession;
  totalFoundationDays: number;
  initialDurationMin: DurationMinutes;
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
  onCompleteSession: (sessionId: string) => void;
  onSaveReflection: (sessionId: string, note: string) => void;
  onSaveCheckIn: (sessionId: string, tag: CheckInTag) => void;
}

const DURATION_OPTIONS: DurationMinutes[] = [3, 5, 10];

const CHECK_IN_OPTIONS: { id: CheckInTag; label: string }[] = [
  { id: 'peace', label: 'Peace' },
  { id: 'presence', label: 'Presence' },
  { id: 'connection', label: 'Connection' },
];

export function PlayerScreen({
  session,
  totalFoundationDays,
  initialDurationMin,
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
  onCompleteSession,
  onSaveReflection,
  onSaveCheckIn,
}: PlayerScreenProps) {
  const [durationMin, setDurationMin] = useState<DurationMinutes>(initialDurationMin);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [prayerText, setPrayerText] = useState(savedReflection);
  const [prayerOffered, setPrayerOffered] = useState(false);
  const [selectedCheckIn, setSelectedCheckIn] = useState<CheckInTag | undefined>(savedCheckIn);
  const [showGrounding, setShowGrounding] = useState(false);
  const [voiceOptions, setVoiceOptions] = useState<VoiceOption[]>([]);
  const [selectedVoiceName, setSelectedVoiceName] = useState('');

  const audioRef = useRef<QuietAudioEngine | null>(null);
  const voiceRef = useRef<QuietVoiceGuide | null>(null);
  const wakeLockRef = useRef<ScreenWakeLock | null>(null);
  const bellRungIndexRef = useRef<number | null>(null);
  const spokenCueIndexRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  const timeline = useMemo(
    () => buildScheduledTimeline(session.cues, durationMin),
    [session.cues, durationMin]
  );

  // Initialize and dispose Web Audio hymn engine + Web Speech voice guide
  useEffect(() => {
    const engine = new QuietAudioEngine();
    const voice = new QuietVoiceGuide(voiceGuideEnabled, (options, activeName) => {
      setVoiceOptions(options);
      setSelectedVoiceName(activeName);
    });
    const wakeLock = new ScreenWakeLock();
    audioRef.current = engine;
    voiceRef.current = voice;
    wakeLockRef.current = wakeLock;
    return () => {
      wakeLock.dispose();
      voice.dispose();
      engine.dispose();
      wakeLockRef.current = null;
      voiceRef.current = null;
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync hymn volume slider immediately
  useEffect(() => {
    audioRef.current?.setHymnVolume(ambientVolume);
  }, [ambientVolume]);

  // Sync voice toggle immediately
  useEffect(() => {
    voiceRef.current?.setEnabled(voiceGuideEnabled);
    if (!voiceGuideEnabled) {
      audioRef.current?.setDucked(false);
    }
  }, [voiceGuideEnabled]);

  // Keep screen awake during active meditation; release on pause or completion
  useEffect(() => {
    if (isPlaying && !isFinished) {
      wakeLockRef.current?.acquire();
    } else {
      wakeLockRef.current?.release();
    }
  }, [isPlaying, isFinished]);

  // Smooth playback timer using monotonic timestamps
  useEffect(() => {
    if (!isPlaying || isFinished) return;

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
  }, [isPlaying, isFinished, timeline.totalSec]);

  const activeCue = useMemo(
    () => getActiveCueAtTime(timeline.items, elapsedSec),
    [timeline.items, elapsedSec]
  );

  const speakCueNow = (index: number, text: string, audioSrc: string | null) => {
    if (!voiceGuideEnabled) return;
    spokenCueIndexRef.current = index;
    voiceRef.current?.speak(text, audioSrc, {
      onStart: () => audioRef.current?.setDucked(true),
      onEnd: () => audioRef.current?.setDucked(false),
    });
  };

  // Trigger spoken voice cues and closing chime cleanly as cues advance
  useEffect(() => {
    if (!isPlaying || !activeCue) return;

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
      audioRef.current?.setDucked(false);
      audioRef.current?.playChime();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, activeCue, voiceGuideEnabled]);

  // Handle natural completion when timeline finishes
  useEffect(() => {
    if (elapsedSec >= timeline.totalSec && !completedRef.current) {
      completedRef.current = true;
      setIsPlaying(false);
      setIsFinished(true);
      voiceRef.current?.stop();
      audioRef.current?.setDucked(false);
      audioRef.current?.pauseHymn();
      if (bellRungIndexRef.current === null) {
        audioRef.current?.playChime();
      }
      onCompleteSession(session.id);
    }
  }, [elapsedSec, timeline.totalSec, onCompleteSession, session.id]);

  const handleTogglePlay = () => {
    if (isFinished) {
      completedRef.current = false;
      bellRungIndexRef.current = null;
      spokenCueIndexRef.current = null;
      setPrayerOffered(false);
      setElapsedSec(0);
      setIsFinished(false);
      setIsPlaying(true);
      audioRef.current?.resetHymnPosition();
      audioRef.current?.startHymn(ambientVolume);
      const firstCue = timeline.items[0];
      if (firstCue && firstCue.cue.type === 'voice') {
        speakCueNow(firstCue.index, firstCue.cue.text, firstCue.cue.audioSrc);
      }
      return;
    }

    if (isPlaying) {
      setIsPlaying(false);
      voiceRef.current?.pause();
      audioRef.current?.setDucked(false);
      audioRef.current?.pauseHymn();
    } else {
      setIsPlaying(true);
      audioRef.current?.startHymn(ambientVolume);
      if (activeCue && activeCue.cue.type === 'voice') {
        if (spokenCueIndexRef.current === activeCue.index) {
          voiceRef.current?.resume();
        } else {
          speakCueNow(activeCue.index, activeCue.cue.text, activeCue.cue.audioSrc);
        }
      }
    }
  };

  const handleFinishEarlyToPray = () => {
    completedRef.current = true;
    setIsPlaying(false);
    setIsFinished(true);
    voiceRef.current?.stop();
    audioRef.current?.setDucked(false);
    audioRef.current?.pauseHymn();
    audioRef.current?.playChime();
    onCompleteSession(session.id);
  };

  const handleSelectDuration = (nextMin: DurationMinutes) => {
    if (nextMin === durationMin) return;
    const prevTotal = timeline.totalSec;
    const ratio = prevTotal > 0 ? Math.min(1, elapsedSec / prevTotal) : 0;
    const nextTimeline = buildScheduledTimeline(session.cues, nextMin);

    setDurationMin(nextMin);
    onChangeDuration(nextMin);

    if (isFinished) {
      completedRef.current = false;
      bellRungIndexRef.current = null;
      spokenCueIndexRef.current = null;
      setIsFinished(false);
      setElapsedSec(0);
    } else {
      setElapsedSec(Math.min(nextTimeline.totalSec - 1, ratio * nextTimeline.totalSec));
    }
  };

  const handleOfferPrayer = () => {
    onSaveReflection(session.id, prayerText);
    setPrayerOffered(true);
  };

  const handleOpenGrounding = () => {
    if (isPlaying) {
      setIsPlaying(false);
      voiceRef.current?.pause();
      audioRef.current?.setDucked(false);
      audioRef.current?.pauseHymn();
    }
    setShowGrounding(true);
  };

  const badgeText =
    session.category === 'foundation' && session.dayNumber
      ? `Day ${session.dayNumber} of ${totalFoundationDays}`
      : session.category === 'theme'
        ? 'Theme'
        : 'Right Now';

  const progressRatio =
    timeline.totalSec > 0 ? Math.min(1, elapsedSec / timeline.totalSec) : 0;
  const remainingSec = Math.max(0, Math.ceil(timeline.totalSec - elapsedSec));

  const captionText = isFinished
    ? 'Your quiet meditation is complete. Respond to God with a brief closing prayer below.'
    : !activeCue
      ? session.focus
      : activeCue.cue.type === 'voice'
        ? activeCue.cue.text
        : activeCue.cue.type === 'silence'
          ? 'Meditate gently on the verse above as you follow the unhurried rhythm.'
          : 'Listen to the closing chime.';

  const cueKind = !activeCue ? 'idle' : activeCue.cue.type;
  const hymnPercent = Math.round(ambientVolume * 100);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between px-6 pt-5 pb-8">
      {/* Header */}
      <header className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            voiceRef.current?.stop();
            audioRef.current?.pauseHymn();
            onBack();
          }}
          className="-ml-2 inline-flex min-h-[48px] min-w-[48px] items-center gap-1.5 rounded-xl px-2 text-sm font-medium text-charcoal transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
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

        <span className="shrink-0 whitespace-nowrap rounded-full bg-surface px-3 py-1 text-xs font-semibold tracking-wider uppercase text-sage">
          {badgeText}
        </span>
      </header>

      {/* Center session title, Scripture anchor, ring, and guidance */}
      <section className="my-4 flex flex-col items-center text-center">
        <h1 className="font-serif text-2xl leading-snug font-normal text-charcoal">
          {session.title}
        </h1>

        {/* Single-verse BSB Scripture Anchor */}
        <blockquote className="mt-4 w-full rounded-2xl border border-border-warm bg-card px-4 py-3.5 text-center shadow-[0_1px_2px_rgba(35,34,32,0.03)]">
          <p className="font-serif text-base leading-relaxed italic text-charcoal">
            “{session.scripture.text}”
          </p>
          <footer className="mt-1.5 text-xs font-semibold tracking-wider uppercase text-sage">
            {session.scripture.reference} · {session.scripture.translation}
          </footer>
        </blockquote>

        {!isFinished && (
          <>
            <div className="mt-5">
              <BreathingRing
                progress={progressRatio}
                elapsedSec={elapsedSec}
                remainingSec={remainingSec}
                isPlaying={isPlaying}
                isFinished={isFinished}
                openEyesMode={openEyesMode}
                breathingPattern={breathingPattern}
                cueKind={cueKind}
              />
            </div>

            <div
              className="mt-4 flex min-h-[76px] max-w-sm items-center justify-center px-1"
              aria-live="polite"
            >
              <p className="font-serif text-base leading-relaxed text-charcoal">
                {captionText}
              </p>
            </div>
          </>
        )}
      </section>

      {/* Controls or Closing Prayer Response */}
      <section className="space-y-3.5">
        {isFinished ? (
          <div className="space-y-4 rounded-2xl border border-border-warm bg-card p-5">
            <div>
              <p className="text-xs font-semibold tracking-wider uppercase text-sage">
                Closing response
              </p>
              <h2 className="mt-1 font-serif text-xl font-normal text-charcoal">
                Offer a closing prayer
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-stone-muted">
                {session.closingPrayerPrompt}
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="closing-prayer" className="sr-only">
                Your closing prayer response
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
                <div className="flex items-center justify-between rounded-xl bg-sage-soft px-3.5 py-2.5 text-sm text-charcoal">
                  <span className="font-medium text-sage">
                    Prayer offered &amp; saved privately. You may rest now.
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleOfferPrayer}
                  className="flex min-h-[52px] w-full items-center justify-center rounded-xl bg-sage px-5 py-3 text-base font-medium text-white transition-colors hover:bg-sage-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
                >
                  Offer prayer &amp; rest
                </button>
              )}
            </div>

            {/* Gentle 3-tap post-session check-in */}
            <div className="pt-1">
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
              onClick={onBack}
              className={`flex min-h-[52px] w-full items-center justify-center rounded-xl px-5 py-3 text-base font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage ${
                prayerOffered
                  ? 'bg-sage text-white hover:bg-sage-dark'
                  : 'border border-border-warm bg-paper text-charcoal hover:bg-surface'
              }`}
            >
              Return to {backLabel}
            </button>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="flex min-h-[48px] items-center justify-center rounded-xl px-3 text-sm font-medium text-stone-muted transition-colors hover:bg-surface hover:text-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
              >
                Meditate again
              </button>
              <button
                type="button"
                onClick={handleOpenGrounding}
                className="flex min-h-[48px] items-center justify-center rounded-xl px-3 text-sm font-medium text-stone-muted transition-colors hover:bg-surface hover:text-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
              >
                Need to ground?
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Single Primary Action: Large Play / Pause */}
            <div className="flex justify-center">
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label={isPlaying ? 'Pause session' : 'Play session'}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-sage text-white shadow-sm transition-colors hover:bg-sage-dark focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sage"
              >
                {isPlaying ? (
                  <svg
                    className="h-7 w-7"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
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

            {/* Breathing Pattern Selector (6/min, Box 4-4-4-4, 4-7-8) */}
            <div>
              <div className="mb-1.5 flex items-center justify-between px-1 text-xs">
                <span id="breath-pattern-label" className="font-medium text-charcoal">
                  Breathing pace
                </span>
                <span className="text-[11px] text-stone-muted">
                  Skip holds if tight
                </span>
              </div>
              <div
                role="group"
                aria-labelledby="breath-pattern-label"
                className="grid grid-cols-3 gap-2 rounded-2xl bg-surface p-1.5"
              >
                {BREATHING_PATTERNS.map((pattern) => {
                  const selected = breathingPattern === pattern.id;
                  return (
                    <button
                      key={pattern.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onChangeBreathingPattern(pattern.id)}
                      className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl px-2 py-1 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage ${
                        selected
                          ? 'bg-card text-charcoal shadow-xs ring-1 ring-border-warm'
                          : 'text-stone-muted hover:text-charcoal'
                      }`}
                    >
                      <span className="text-xs font-semibold leading-tight">
                        {pattern.shortLabel}
                      </span>
                      <span className="text-[11px] leading-tight text-stone-muted">
                        {pattern.subLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Duration Toggle */}
            <div>
              <span className="sr-only" id="duration-label">
                Session duration
              </span>
              <div
                role="group"
                aria-labelledby="duration-label"
                className="grid grid-cols-3 gap-2 rounded-2xl bg-surface p-1.5"
              >
                {DURATION_OPTIONS.map((minutes) => {
                  const selected = durationMin === minutes;
                  return (
                    <button
                      key={minutes}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handleSelectDuration(minutes)}
                      className={`min-h-[48px] rounded-xl text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage ${
                        selected
                          ? 'bg-card text-charcoal shadow-xs ring-1 ring-border-warm'
                          : 'text-stone-muted hover:text-charcoal'
                      }`}
                    >
                      {minutes} min
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Ambient Hymn Pad Volume Slider & Voice Selector */}
            <div className="rounded-2xl border border-border-warm bg-card px-4 pt-3 pb-2">
              <div className="flex items-center justify-between gap-2 text-xs font-medium">
                <label htmlFor="hymn-volume" className="text-charcoal">
                  Ambient hymn pad{' '}
                  <span className="font-normal text-stone-muted">
                    (Be Thou My Vision)
                  </span>
                </label>
                <span className="shrink-0 tabular-nums text-stone-muted">
                  {hymnPercent === 0 ? 'Off' : `${hymnPercent}%`}
                </span>
              </div>
              <input
                id="hymn-volume"
                type="range"
                min={0}
                max={100}
                step={5}
                value={hymnPercent}
                onChange={(e) => onChangeAmbientVolume(Number(e.target.value) / 100)}
                aria-label="Ambient hymn pad volume"
                className="ambient-slider"
              />
              {voiceGuideEnabled && voiceOptions.length > 1 && (
                <div className="mt-1 flex items-center justify-between gap-3 border-t border-border-warm/70 pt-2">
                  <label htmlFor="voice-select" className="shrink-0 text-xs font-medium text-stone-muted">
                    Guide voice
                  </label>
                  <select
                    id="voice-select"
                    value={selectedVoiceName}
                    onChange={(e) => {
                      const next = e.target.value;
                      setSelectedVoiceName(next);
                      voiceRef.current?.setVoiceByName(next);
                    }}
                    className="min-h-[48px] max-w-[200px] truncate rounded-xl border border-border-warm bg-paper px-2.5 text-xs text-charcoal focus:border-sage focus:outline-2 focus:outline-offset-0 focus:outline-sage"
                  >
                    {voiceOptions.map((opt) => (
                      <option key={opt.name} value={opt.name}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Voice Guide, Open-Eyes Anchor & Grounding Controls */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                aria-pressed={voiceGuideEnabled}
                onClick={() => onToggleVoiceGuide(!voiceGuideEnabled)}
                className={`flex min-h-[48px] items-center justify-center rounded-xl border px-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage ${
                  voiceGuideEnabled
                    ? 'border-sage bg-sage-soft text-charcoal'
                    : 'border-border-warm bg-card text-stone-muted hover:text-charcoal'
                }`}
              >
                Voice: {voiceGuideEnabled ? 'On' : 'Off'}
              </button>
              <button
                type="button"
                aria-pressed={openEyesMode}
                onClick={() => onToggleOpenEyesMode(!openEyesMode)}
                className={`flex min-h-[48px] items-center justify-center rounded-xl border px-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage ${
                  openEyesMode
                    ? 'border-sage bg-sage-soft text-charcoal'
                    : 'border-border-warm bg-card text-stone-muted hover:text-charcoal'
                }`}
              >
                Eyes open: {openEyesMode ? 'On' : 'Off'}
              </button>
              <button
                type="button"
                onClick={handleOpenGrounding}
                className="flex min-h-[48px] items-center justify-center rounded-xl border border-border-warm bg-card px-2 text-xs font-medium text-stone-muted transition-colors hover:bg-surface hover:text-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
              >
                Ground?
              </button>
            </div>

            {/* Quiet shortcut to closing prayer response */}
            <button
              type="button"
              onClick={handleFinishEarlyToPray}
              className="flex min-h-[48px] w-full items-center justify-center rounded-xl text-xs font-medium text-stone-muted transition-colors hover:bg-surface hover:text-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
            >
              Finish &amp; offer closing prayer →
            </button>
          </>
        )}
      </section>

      {showGrounding && <GroundingDrawer onClose={() => setShowGrounding(false)} />}
    </main>
  );
}
