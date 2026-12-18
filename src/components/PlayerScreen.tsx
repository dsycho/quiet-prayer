import { useEffect, useMemo, useRef, useState } from 'react';
import { QuietAudioEngine } from '../lib/audioEngine';
import { buildScheduledTimeline, getActiveCueAtTime } from '../lib/timeline';
import type { CheckInTag, DurationMinutes, PrayerSession } from '../types/prayer';
import { BreathingRing } from './BreathingRing';
import { GroundingDrawer } from './GroundingDrawer';

interface PlayerScreenProps {
  session: PrayerSession;
  totalFoundationDays: number;
  initialDurationMin: DurationMinutes;
  ambientVolume: number;
  openEyesMode: boolean;
  savedReflection: string;
  savedCheckIn?: CheckInTag;
  backLabel: string;
  onBack: () => void;
  onChangeDuration: (minutes: DurationMinutes) => void;
  onChangeAmbientVolume: (volume: number) => void;
  onToggleOpenEyesMode: (enabled: boolean) => void;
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
  savedReflection,
  savedCheckIn,
  backLabel,
  onBack,
  onChangeDuration,
  onChangeAmbientVolume,
  onToggleOpenEyesMode,
  onCompleteSession,
  onSaveReflection,
  onSaveCheckIn,
}: PlayerScreenProps) {
  const [durationMin, setDurationMin] = useState<DurationMinutes>(initialDurationMin);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [reflection, setReflection] = useState(savedReflection);
  const [reflectionSaved, setReflectionSaved] = useState(false);
  const [selectedCheckIn, setSelectedCheckIn] = useState<CheckInTag | undefined>(savedCheckIn);
  const [showGrounding, setShowGrounding] = useState(false);

  const audioRef = useRef<QuietAudioEngine | null>(null);
  const bellRungIndexRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  const timeline = useMemo(
    () => buildScheduledTimeline(session.cues, durationMin),
    [session.cues, durationMin]
  );

  // Initialize and dispose Web Audio engine per player mount
  useEffect(() => {
    const engine = new QuietAudioEngine();
    audioRef.current = engine;
    return () => {
      engine.dispose();
      audioRef.current = null;
    };
  }, []);

  // Sync ambient slider changes immediately while playing
  useEffect(() => {
    audioRef.current?.setAmbientVolume(ambientVolume);
  }, [ambientVolume]);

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

  // Trigger subtle closing chime when reaching a bell cue
  useEffect(() => {
    if (!isPlaying || !activeCue) return;
    if (
      activeCue.cue.type === 'bell' &&
      bellRungIndexRef.current !== activeCue.index
    ) {
      bellRungIndexRef.current = activeCue.index;
      audioRef.current?.playChime();
    }
  }, [isPlaying, activeCue]);

  // Handle natural completion when timeline finishes
  useEffect(() => {
    if (elapsedSec >= timeline.totalSec && !completedRef.current) {
      completedRef.current = true;
      setIsPlaying(false);
      setIsFinished(true);
      audioRef.current?.pauseAmbient();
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
      setElapsedSec(0);
      setIsFinished(false);
      setIsPlaying(true);
      audioRef.current?.startAmbient(ambientVolume);
      return;
    }

    if (isPlaying) {
      setIsPlaying(false);
      audioRef.current?.pauseAmbient();
    } else {
      setIsPlaying(true);
      audioRef.current?.startAmbient(ambientVolume);
    }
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
      setIsFinished(false);
      setElapsedSec(0);
    } else {
      setElapsedSec(Math.min(nextTimeline.totalSec - 1, ratio * nextTimeline.totalSec));
    }
  };

  const handleReflectionChange = (value: string) => {
    setReflection(value);
    setReflectionSaved(false);
    onSaveReflection(session.id, value);
    if (value.trim().length > 0) {
      setReflectionSaved(true);
    }
  };

  const handleOpenGrounding = () => {
    if (isPlaying) {
      setIsPlaying(false);
      audioRef.current?.pauseAmbient();
    }
    setShowGrounding(true);
  };

  const badgeText =
    session.category === 'foundation' && session.dayNumber
      ? `Day ${session.dayNumber} of ${totalFoundationDays}`
      : 'Right Now';

  const progressRatio =
    timeline.totalSec > 0 ? Math.min(1, elapsedSec / timeline.totalSec) : 0;
  const remainingSec = Math.max(0, Math.ceil(timeline.totalSec - elapsedSec));

  const captionText = isFinished
    ? 'Offer this quiet time once and rest as you step back into your day.'
    : !activeCue
      ? session.focus
      : activeCue.cue.type === 'voice'
        ? activeCue.cue.text
        : activeCue.cue.type === 'silence'
          ? 'Rest in quiet stillness. Follow the slow 6-breaths-per-minute pace if helpful.'
          : 'Listen to the closing chime.';

  const cueKind = !activeCue ? 'idle' : activeCue.cue.type;
  const ambientPercent = Math.round(ambientVolume * 100);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between px-6 pt-6 pb-8">
      {/* Header */}
      <header className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            audioRef.current?.pauseAmbient();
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

      {/* Center session title, ring, and caption */}
      <section className="my-5 flex flex-col items-center text-center">
        <h1 className="font-serif text-2xl leading-snug font-normal text-charcoal">
          {session.title}
        </h1>

        <div className="mt-6">
          <BreathingRing
            progress={progressRatio}
            elapsedSec={elapsedSec}
            remainingSec={remainingSec}
            isPlaying={isPlaying}
            isFinished={isFinished}
            openEyesMode={openEyesMode}
            cueKind={cueKind}
          />
        </div>

        <div
          className="mt-6 flex min-h-[92px] max-w-sm items-center justify-center px-2"
          aria-live="polite"
        >
          <p className="font-serif text-lg leading-relaxed text-charcoal">
            {captionText}
          </p>
        </div>
      </section>

      {/* Controls or Completion Reflection */}
      <section className="space-y-4">
        {isFinished ? (
          <div className="space-y-4 rounded-2xl border border-border-warm bg-card p-5">
            {/* Gentle 3-tap post-session check-in */}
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

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="reflection-note"
                  className="text-sm font-medium text-charcoal"
                >
                  One-line reflection (optional)
                </label>
                {reflectionSaved && (
                  <span className="text-xs font-medium text-sage">Saved</span>
                )}
              </div>
              <input
                id="reflection-note"
                type="text"
                maxLength={140}
                value={reflection}
                onChange={(e) => handleReflectionChange(e.target.value)}
                placeholder="A quiet word or gratitude to remember..."
                className="min-h-[48px] w-full rounded-xl border border-border-warm bg-paper px-3.5 text-sm text-charcoal placeholder:text-stone-muted/75 focus:border-sage focus:outline-2 focus:outline-offset-0 focus:outline-sage"
              />
            </div>

            <button
              type="button"
              onClick={onBack}
              className="flex min-h-[52px] w-full items-center justify-center rounded-xl bg-sage px-5 py-3 text-base font-medium text-white transition-colors hover:bg-sage-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
            >
              Return to {backLabel}
            </button>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="flex min-h-[48px] items-center justify-center rounded-xl px-3 text-sm font-medium text-stone-muted transition-colors hover:bg-surface hover:text-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
              >
                Pray again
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

            {/* Ambient Volume Slider */}
            <div className="rounded-2xl border border-border-warm bg-card px-4 pt-3 pb-1">
              <div className="flex items-center justify-between text-xs font-medium">
                <label htmlFor="ambient-volume" className="text-charcoal">
                  Ambient rain
                </label>
                <span className="tabular-nums text-stone-muted">
                  {ambientPercent === 0 ? 'Off' : `${ambientPercent}%`}
                </span>
              </div>
              <input
                id="ambient-volume"
                type="range"
                min={0}
                max={100}
                step={5}
                value={ambientPercent}
                onChange={(e) => onChangeAmbientVolume(Number(e.target.value) / 100)}
                aria-label="Ambient rain volume"
                className="ambient-slider"
              />
            </div>

            {/* Trauma-safe utility controls: Open-Eyes Anchor & Grounding Drawer */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={openEyesMode}
                onClick={() => onToggleOpenEyesMode(!openEyesMode)}
                className={`flex min-h-[48px] items-center justify-center rounded-xl border px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage ${
                  openEyesMode
                    ? 'border-sage bg-sage-soft text-charcoal'
                    : 'border-border-warm bg-card text-stone-muted hover:text-charcoal'
                }`}
              >
                Open-eyes: {openEyesMode ? 'On' : 'Off'}
              </button>
              <button
                type="button"
                onClick={handleOpenGrounding}
                className="flex min-h-[48px] items-center justify-center rounded-xl border border-border-warm bg-card px-3 text-xs font-medium text-stone-muted transition-colors hover:bg-surface hover:text-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
              >
                Need to ground?
              </button>
            </div>
          </>
        )}
      </section>

      {showGrounding && <GroundingDrawer onClose={() => setShowGrounding(false)} />}
    </main>
  );
}
