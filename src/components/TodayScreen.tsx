import { useMemo, useState } from 'react';
import type { DailyDay } from '../lib/dailyVerse';
import { getLocalDateKey } from '../lib/storage';
import type { DailyMode, PrayerProgress, PrayerSession, PrayerTrack } from '../types/prayer';
import { DailyVerseCard } from './DailyVerseCard';

interface TodayScreenProps {
  tracks: PrayerTrack[];
  activeTrack: PrayerTrack;
  progress: PrayerProgress;
  dailyDay: DailyDay;
  prayedDailyToday: boolean;
  onStartSession: (session: PrayerSession) => void;
  onSelectTrack: (trackId: string) => void;
  onOpenRightNow: () => void;
  onOpenWebsite: () => void;
  onClearData: () => void;
  onChangeDailyMode: (mode: DailyMode) => void;
  onBeginDaily: () => void;
  onKeepDaily: () => void;
  onReleaseDaily: () => void;
}

const DURATION_WORDS = { 3: 'three', 5: 'five', 10: 'ten' } as const;

export function TodayScreen({
  tracks,
  activeTrack,
  progress,
  dailyDay,
  prayedDailyToday,
  onStartSession,
  onSelectTrack,
  onOpenRightNow,
  onOpenWebsite,
  onClearData,
  onChangeDailyMode,
  onBeginDaily,
  onKeepDaily,
  onReleaseDaily,
}: TodayScreenProps) {
  const [showDays, setShowDays] = useState(false);
  const [showTracks, setShowTracks] = useState(false);
  const [showDataOptions, setShowDataOptions] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const completedInTrack = activeTrack.sessions.filter((s) =>
    progress.completedSessionIds.includes(s.id)
  ).length;
  const trackComplete = completedInTrack === activeTrack.sessions.length;
  const nextSession =
    activeTrack.sessions.find((s) => !progress.completedSessionIds.includes(s.id)) ??
    activeTrack.sessions[activeTrack.sessions.length - 1];

  const suggestedNextTrack = useMemo(() => {
    const idx = tracks.findIndex((t) => t.id === activeTrack.id);
    if (idx === -1) return null;
    for (let i = idx + 1; i < tracks.length; i++) {
      const t = tracks[i];
      const done = t.sessions.every((s) => progress.completedSessionIds.includes(s.id));
      if (!done) return t;
    }
    return null;
  }, [tracks, activeTrack.id, progress.completedSessionIds]);

  // Evening Examen gentle suggestion after 6:00 p.m. local time
  const isEvening = typeof window !== 'undefined' && new Date().getHours() >= 18;
  const examenTrack = tracks.find((t) => t.eveningSuggested);
  const nextExamenSession = examenTrack
    ? (examenTrack.sessions.find((s) => !progress.completedSessionIds.includes(s.id)) ??
      examenTrack.sessions[examenTrack.sessions.length - 1])
    : null;
  const showEveningNudge =
    isEvening && examenTrack && nextExamenSession && activeTrack.id !== examenTrack.id;

  // Detect gentle return after a gap: say "Pick up at Day X", never "You missed N days"
  const todayKey = getLocalDateKey();
  const lastPausedDate = progress.pausedDates[progress.pausedDates.length - 1];
  const returningAfterGap =
    Boolean(lastPausedDate) &&
    lastPausedDate !== todayKey &&
    completedInTrack > 0 &&
    !trackComplete &&
    (nextSession.dayNumber ?? 1) > 1;

  const daysInStillness = progress.pausedDates.length;
  const stillnessLabel =
    daysInStillness === 1
      ? '1 day in stillness'
      : `${daysInStillness} days in stillness`;

  const displayDuration =
    activeTrack.defaultDurationMin === 10
      ? 10
      : progress.preferredDurationMin;

  // A track in progress stays on top; otherwise Today's verse is the main card.
  const dailyOnTop = trackComplete;

  const greetingText = dailyOnTop
    ? `Take ${DURATION_WORDS[progress.preferredDurationMin]} quiet minutes`
    : returningAfterGap
      ? `Pick up at Day ${nextSession.dayNumber}`
      : activeTrack.defaultDurationMin === 10
        ? 'Take ten quiet minutes'
        : 'Take five quiet minutes';

  const dailyCardProps = {
    day: dailyDay,
    mode: progress.dailyMode,
    durationMin: progress.preferredDurationMin,
    prayedToday: prayedDailyToday,
    onChangeMode: onChangeDailyMode,
    onBegin: onBeginDaily,
    onKeep: onKeepDaily,
    onRelease: onReleaseDaily,
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between px-6 pt-12 pb-8">
      <div>
        {/* Calm Header */}
        <header className="flex items-center justify-between gap-4">
          <p className="text-xs font-medium tracking-widest uppercase text-stone-muted">
            {dailyOnTop ? dailyDay.season.label : activeTrack.title}
          </p>
        </header>

        {/* Quiet Greeting */}
        <section className="mt-9">
          <h1 className="font-serif text-[2.1rem] leading-tight font-normal tracking-tight text-charcoal">
            {greetingText}
          </h1>
          <p className="mt-2.5 text-base leading-relaxed text-stone-muted">
            {dailyOnTop ? dailyDay.season.line : activeTrack.tagline}
          </p>
        </section>

        {/* One main card: Today's verse (no track in progress) OR the track's next day */}
        {dailyOnTop ? (
          <>
            <DailyVerseCard {...dailyCardProps} />
            {suggestedNextTrack && (
              <button
                type="button"
                onClick={() => {
                  onSelectTrack(suggestedNextTrack.id);
                  onStartSession(suggestedNextTrack.sessions[0]);
                }}
                className="mt-4 flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl border border-border-warm bg-surface/65 px-4 py-3 text-left transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
              >
                <div>
                  <span className="block text-xs font-semibold tracking-wider uppercase text-sage">
                    A path to try next · Track {suggestedNextTrack.order}
                  </span>
                  <span className="block text-sm font-medium text-charcoal">
                    {suggestedNextTrack.title}
                  </span>
                </div>
                <span className="shrink-0 text-xs font-medium text-stone-muted">
                  {suggestedNextTrack.sessions.length} days →
                </span>
              </button>
            )}
          </>
        ) : (
          <>
          <section
            aria-label="Next session"
            className="mt-8 rounded-2xl border border-border-warm bg-card p-6 shadow-[0_1px_3px_rgba(35,34,32,0.04)]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase text-sage">
                Day {nextSession.dayNumber} of {activeTrack.sessions.length}
                {progress.completedSessionIds.includes(nextSession.id) && (
                  <svg
                    className="h-4 w-4 text-sage"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-label="Completed"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.704 5.29a1 1 0 0 1 .006 1.414l-7.2 7.25a1 1 0 0 1-1.42 0l-3.3-3.32a1 1 0 1 1 1.42-1.41l2.59 2.606 6.49-6.535a1 1 0 0 1 1.414-.005Z"
                      clipRule="evenodd"
                    />
                  </svg>
                )}
              </span>
              <span className="text-xs font-medium text-stone-muted">
                {nextSession.scripture.reference} · {displayDuration} min
              </span>
            </div>

            <h2 className="mt-3 font-serif text-2xl leading-snug font-normal text-charcoal">
              {nextSession.title}
            </h2>

            <p className="mt-2.5 text-base leading-relaxed text-stone-muted">
              {nextSession.focus}
            </p>

            <button
              type="button"
              onClick={() => onStartSession(nextSession)}
              className="mt-6 flex min-h-[52px] w-full items-center justify-center rounded-xl bg-sage px-5 py-3 text-base font-medium text-white transition-colors hover:bg-sage-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
            >
              Begin
            </button>
          </section>
          <DailyVerseCard {...dailyCardProps} compact />
          </>
        )}

        {/* Quiet Evening Examen suggestion after 6 p.m. */}
        {showEveningNudge && nextExamenSession && (
          <button
            type="button"
            onClick={() => onStartSession(nextExamenSession)}
            className="mt-4 flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl border border-border-warm bg-surface/65 px-4 py-3 text-left transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
          >
            <div>
              <span className="block text-xs font-semibold tracking-wider uppercase text-sage">
                Evening Examen · Day {nextExamenSession.dayNumber}
              </span>
              <span className="block text-sm font-medium text-charcoal">
                {nextExamenSession.title}
              </span>
            </div>
            <span className="shrink-0 text-xs font-medium text-stone-muted">5 min →</span>
          </button>
        )}

        {/* Quiet Secondary Links */}
        <nav aria-label="Course navigation" className="mt-6 space-y-1.5">
          <button
            type="button"
            onClick={onOpenRightNow}
            className="flex min-h-[48px] w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-medium text-charcoal transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
          >
            <span>
              Right Now &amp; Seasons{' '}
              <span className="font-normal text-stone-muted">
                — 3-min resets &amp; themes
              </span>
            </span>
            <svg
              className="h-5 w-5 text-stone-muted"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M7.22 5.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.75.75 0 1 1-1.06-1.06L10.94 10 7.22 6.28a.75.75 0 0 1 0-1.06Z"
                clipRule="evenodd"
              />
            </svg>
          </button>

          {/* Browse Days in Current Track */}
          <button
            type="button"
            onClick={() => {
              setShowDays((prev) => !prev);
              setShowTracks(false);
            }}
            aria-expanded={showDays}
            aria-controls="days-list"
            className="flex min-h-[48px] w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-medium text-charcoal transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
          >
            <span>
              Browse Days 1–{activeTrack.sessions.length}{' '}
              <span className="font-normal text-stone-muted">
                ({completedInTrack} of {activeTrack.sessions.length})
              </span>
            </span>
            <svg
              className={`h-5 w-5 text-stone-muted transition-transform duration-200 ${
                showDays ? 'rotate-180' : ''
              }`}
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M5.22 7.72a.75.75 0 0 1 1.06 0L10 11.44l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 8.78a.75.75 0 0 1 0-1.06Z"
                clipRule="evenodd"
              />
            </svg>
          </button>

          {showDays && (
            <ol
              id="days-list"
              className="space-y-1.5 rounded-2xl border border-border-warm bg-card p-2"
            >
              {activeTrack.sessions.map((session) => {
                const isDone = progress.completedSessionIds.includes(session.id);
                const isNext = session.id === nextSession.id;
                return (
                  <li key={session.id}>
                    <button
                      type="button"
                      onClick={() => onStartSession(session)}
                      className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage ${
                        isNext ? 'bg-sage-soft/50' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-medium ${
                            isDone
                              ? 'bg-sage-soft text-sage'
                              : 'border border-border-warm bg-paper text-stone-muted'
                          }`}
                          aria-hidden="true"
                        >
                          {isDone ? (
                            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                              <path
                                fillRule="evenodd"
                                d="M16.704 5.29a1 1 0 0 1 .006 1.414l-7.2 7.25a1 1 0 0 1-1.42 0l-3.3-3.32a1 1 0 1 1 1.42-1.41l2.59 2.606 6.49-6.535a1 1 0 0 1 1.414-.005Z"
                                clipRule="evenodd"
                              />
                            </svg>
                          ) : (
                            session.dayNumber
                          )}
                        </span>
                        <div>
                          <span className="block text-sm font-medium text-charcoal">
                            Day {session.dayNumber}: {session.title}
                          </span>
                          <span className="block text-xs text-stone-muted">
                            {session.scripture.reference}
                            {progress.reflections[session.id]?.note ? ' · Note saved' : ''}
                          </span>
                        </div>
                      </div>
                      <span className="shrink-0 text-xs text-stone-muted">
                        {isDone ? 'Done' : isNext ? 'Next' : ''}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}

          {/* Switch Track (All 5 Tracks — Suggested Order, Never Locked) */}
          <button
            type="button"
            onClick={() => {
              setShowTracks((prev) => !prev);
              setShowDays(false);
            }}
            aria-expanded={showTracks}
            aria-controls="tracks-list"
            className="flex min-h-[48px] w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-medium text-charcoal transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
          >
            <span>
              Prayer Tracks{' '}
              <span className="font-normal text-stone-muted">
                — {tracks.length} paths
              </span>
            </span>
            <svg
              className={`h-5 w-5 text-stone-muted transition-transform duration-200 ${
                showTracks ? 'rotate-180' : ''
              }`}
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M5.22 7.72a.75.75 0 0 1 1.06 0L10 11.44l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 8.78a.75.75 0 0 1 0-1.06Z"
                clipRule="evenodd"
              />
            </svg>
          </button>

          {showTracks && (
            <ol
              id="tracks-list"
              className="space-y-1.5 rounded-2xl border border-border-warm bg-card p-2"
            >
              {tracks.map((track) => {
                const doneCount = track.sessions.filter((s) =>
                  progress.completedSessionIds.includes(s.id)
                ).length;
                const isActive = track.id === activeTrack.id;
                const isFinished = doneCount === track.sessions.length;
                return (
                  <li key={track.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectTrack(track.id);
                        setShowTracks(false);
                      }}
                      className={`flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage ${
                        isActive ? 'bg-sage-soft/55' : ''
                      }`}
                    >
                      <div>
                        <span className="block text-sm font-medium text-charcoal">
                          {track.order}. {track.shortTitle}
                          {track.eveningSuggested ? ' · Evening' : ''}
                        </span>
                        <span className="block text-xs text-stone-muted">
                          {track.sessions.length} days · {track.defaultDurationMin} min
                        </span>
                      </div>
                      <span className="shrink-0 text-xs font-medium text-sage">
                        {isFinished
                          ? 'Done'
                          : isActive
                            ? 'Current'
                            : `${doneCount}/${track.sessions.length}`}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </nav>

        {/* Quiet cumulative line only — moves forward gently, never spotlights missed days */}
        <div className="mt-6 px-3">
          <button
            type="button"
            onClick={() => {
              setShowDataOptions((prev) => !prev);
              setConfirmClear(false);
            }}
            aria-expanded={showDataOptions}
            className="inline-flex min-h-[48px] items-center gap-2 text-xs font-medium text-stone-muted transition-colors hover:text-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
          >
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-sage" aria-hidden="true" />
            <span>{stillnessLabel}</span>
          </button>

          {showDataOptions && (
            <div className="mt-1 rounded-2xl border border-border-warm/80 bg-card/75 px-4 py-3.5">
              <p className="text-xs leading-relaxed text-stone-muted">
                Your progress and private prayer notes stay only on this device. Sabbath and rest
                days belong in a faithful rhythm.
              </p>
              <div className="mt-2.5 border-t border-border-warm/70 pt-2.5">
                {!confirmClear ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="inline-flex min-h-[48px] items-center rounded-xl px-1 text-xs font-medium text-stone-muted underline decoration-border-warm underline-offset-4 transition-colors hover:text-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
                  >
                    Clear saved progress &amp; prayers on this device
                  </button>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-charcoal">Clear all local notes?</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmClear(false)}
                        className="min-h-[48px] rounded-xl px-3 text-xs font-medium text-stone-muted hover:bg-surface"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClearData();
                          setConfirmClear(false);
                          setShowDataOptions(false);
                        }}
                        className="min-h-[48px] rounded-xl bg-charcoal px-3 text-xs font-medium text-white hover:opacity-90"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <footer className="mt-8 flex items-center justify-between gap-4 pt-2 text-xs text-stone-muted">
        <span>No hurry. Pick up whenever you return.</span>
        <button
          type="button"
          onClick={onOpenWebsite}
          className="inline-flex min-h-[48px] shrink-0 items-center rounded-xl px-2 font-medium text-charcoal underline decoration-border-warm underline-offset-4 transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
        >
          About
        </button>
      </footer>
    </main>
  );
}
