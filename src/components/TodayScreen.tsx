import { useState } from 'react';
import type { DailyDay } from '../lib/dailyVerse';
import {
  getNextSession,
  getSessionLockReason,
  getTrackLockReason,
  isSessionUnlocked,
  isTrackCompleted,
  isTrackUnlocked,
} from '../lib/progression';
import type { DailyMode, PrayerProgress, PrayerSession, PrayerTrack } from '../types/prayer';
import { DailyVerseCard } from './DailyVerseCard';

interface TodayScreenProps {
  tracks: PrayerTrack[];
  progress: PrayerProgress;
  dailyDay: DailyDay;
  prayedDailyToday: boolean;
  onStartSession: (session: PrayerSession) => void;
  onOpenRightNow: () => void;
  onOpenWebsite: () => void;
  onClearData: () => void;
  onChangeDailyMode: (mode: DailyMode) => void;
  onBeginDaily: () => void;
  onKeepDaily: () => void;
  onReleaseDaily: () => void;
}

const DURATION_WORDS = { 3: 'three', 5: 'five', 10: 'ten' } as const;

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage';

const CheckIcon = ({ className = 'h-4 w-4' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <path
      fillRule="evenodd"
      d="M16.704 5.29a1 1 0 0 1 .006 1.414l-7.2 7.25a1 1 0 0 1-1.42 0l-3.3-3.32a1 1 0 1 1 1.42-1.41l2.59 2.606 6.49-6.535a1 1 0 0 1 1.414-.005Z"
      clipRule="evenodd"
    />
  </svg>
);

const LockIcon = ({ className = 'h-3.5 w-3.5' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <path
      fillRule="evenodd"
      d="M10 2a4 4 0 0 0-4 4v2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1V6a4 4 0 0 0-4-4Zm2.5 6V6a2.5 2.5 0 0 0-5 0v2h5Z"
      clipRule="evenodd"
    />
  </svg>
);

const ChevronRight = () => (
  <svg className="h-5 w-5 shrink-0 text-stone-muted" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <path
      fillRule="evenodd"
      d="M7.22 5.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.75.75 0 1 1-1.06-1.06L10.94 10 7.22 6.28a.75.75 0 0 1 0-1.06Z"
      clipRule="evenodd"
    />
  </svg>
);

export function TodayScreen({
  tracks,
  progress,
  dailyDay,
  prayedDailyToday,
  onStartSession,
  onOpenRightNow,
  onOpenWebsite,
  onClearData,
  onChangeDailyMode,
  onBeginDaily,
  onKeepDaily,
  onReleaseDaily,
}: TodayScreenProps) {
  const [openTrackId, setOpenTrackId] = useState<string | null>(null);
  const [peekDayId, setPeekDayId] = useState<string | null>(null);
  const [showDataOptions, setShowDataOptions] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const isDone = (sessionId: string) => progress.completedSessionIds.includes(sessionId);
  const nothingStarted = tracks.every((t) => t.sessions.every((s) => !isDone(s.id)));
  const isEvening = typeof window !== 'undefined' && new Date().getHours() >= 18;
  const daysInStillness = progress.pausedDates.length;

  return (
    <main className="mx-auto w-full max-w-md px-6 pt-10 pb-8">
      {/* Where we are in the church year */}
      <header>
        <p
          className="flex items-center gap-2 text-xs font-semibold tracking-widest uppercase"
          style={{ color: dailyDay.color }}
        >
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: dailyDay.color }}
            aria-hidden="true"
          />
          {dailyDay.label}
        </p>
        <h1 className="mt-4 font-serif text-[2.1rem] leading-tight font-normal tracking-tight text-charcoal">
          Take {DURATION_WORDS[progress.preferredDurationMin]} quiet minutes
        </h1>
        <p className="mt-2 text-base leading-relaxed text-stone-muted">{dailyDay.season.line}</p>
      </header>

      {/* 1 — Today's verse: free, every day */}
      <DailyVerseCard
        day={dailyDay}
        mode={progress.dailyMode}
        durationMin={progress.preferredDurationMin}
        prayedToday={prayedDailyToday}
        onChangeMode={onChangeDailyMode}
        onBegin={onBeginDaily}
        onKeep={onKeepDaily}
        onRelease={onReleaseDaily}
      />

      {/* Quiet way out for hard moments, close to the top */}
      <button
        type="button"
        onClick={onOpenRightNow}
        className={`mt-4 flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl border border-border-warm bg-surface/65 px-4 py-3 text-left transition-colors hover:bg-surface ${focusRing}`}
      >
        <span>
          <span className="block text-sm font-medium text-charcoal">Need a moment right now?</span>
          <span className="block text-xs leading-relaxed text-stone-muted">
            3-minute resets, and Scripture for every moment
          </span>
        </span>
        <ChevronRight />
      </button>

      {/* 2 — Tracks: sequential guided paths */}
      <section aria-labelledby="tracks-heading" className="mt-12">
        <h2 id="tracks-heading" className="font-serif text-2xl font-normal text-charcoal">
          Tracks
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-stone-muted">
          Short guided paths that each teach one way to pray. Begin with Foundations, then choose
          any path. Days open one at a time.
        </p>

        <ul className="mt-4 divide-y divide-border-warm/80 overflow-hidden rounded-2xl border border-border-warm bg-card">
          {tracks.map((track) => {
            const unlocked = isTrackUnlocked(tracks, track.id, progress.completedSessionIds);
            const lockReason = getTrackLockReason(tracks, track.id, progress.completedSessionIds);
            const doneCount = track.sessions.filter((s) => isDone(s.id)).length;
            const finished = isTrackCompleted(track, progress.completedSessionIds);
            const started = doneCount > 0 && !finished;
            const next = getNextSession(track, progress.completedSessionIds);
            const open = openTrackId === track.id;
            const panelId = `track-panel-${track.id}`;

            const status = !unlocked
              ? lockReason
              : finished
                ? 'Walked through'
                : started
                  ? `Next: Day ${next.dayNumber} — ${next.title}`
                  : nothingStarted && track.order === 1
                    ? 'Start here'
                    : 'Ready when you are';

            return (
              <li key={track.id} className={!unlocked ? 'bg-paper/45' : ''}>
                <button
                  type="button"
                  onClick={() => {
                    setOpenTrackId(open ? null : track.id);
                    setPeekDayId(null);
                  }}
                  aria-expanded={open}
                  aria-controls={open ? panelId : undefined}
                  className={`flex min-h-[72px] w-full items-start justify-between gap-3 px-4 py-4 text-left transition-colors hover:bg-surface/60 ${focusRing} focus-visible:-outline-offset-2`}
                >
                  <div className="min-w-0">
                    <span
                      className={`flex flex-wrap items-center gap-x-2 text-base font-medium ${
                        unlocked ? 'text-charcoal' : 'text-charcoal/75'
                      }`}
                    >
                      {!unlocked && <LockIcon className="h-4 w-4 text-stone-muted" />}
                      {track.title}
                      {track.eveningSuggested && (
                        <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-medium text-stone-muted">
                          {isEvening ? 'Tonight' : 'Evenings'}
                        </span>
                      )}
                    </span>
                    <span className="mt-1 block text-sm leading-snug text-stone-muted">
                      {track.tagline}
                    </span>
                    {status && (
                      <span
                        className={`mt-2 flex items-center gap-1 text-xs font-semibold ${
                          unlocked ? 'text-sage' : 'text-stone-muted'
                        }`}
                      >
                        {finished && <CheckIcon className="h-3.5 w-3.5" />}
                        {status}
                      </span>
                    )}
                  </div>
                  <span className="flex shrink-0 items-center gap-1 pt-0.5 text-xs font-medium text-stone-muted">
                    {track.sessions.length} days
                    <svg
                      className={`h-5 w-5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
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
                  </span>
                </button>

                {open && (
                  <div id={panelId} className="px-4 pb-4">
                    {unlocked ? (
                      <button
                        type="button"
                        onClick={() => onStartSession(next)}
                        className={`flex min-h-[52px] w-full items-center justify-center rounded-xl bg-sage px-5 py-3 text-base font-medium text-white transition-colors hover:bg-sage-dark ${focusRing}`}
                      >
                        {started
                          ? `Continue · Day ${next.dayNumber}`
                          : finished
                            ? 'Begin again'
                            : 'Begin Day 1'}
                      </button>
                    ) : (
                      <p className="rounded-xl border border-border-warm/80 bg-surface/60 px-3.5 py-2.5 text-xs leading-relaxed text-stone-muted">
                        {lockReason}. Prayed it before? Tap any day to open it.
                      </p>
                    )}

                    <ol className="mt-3 space-y-0.5" aria-label={`${track.title} days`}>
                      {track.sessions.map((session) => {
                        const done = isDone(session.id);
                        const dayUnlocked = isSessionUnlocked(
                          tracks,
                          session,
                          progress.completedSessionIds
                        );
                        const dayLockReason = getSessionLockReason(
                          tracks,
                          session,
                          progress.completedSessionIds
                        );
                        const isNext = unlocked && !finished && session.id === next.id;

                        if (!dayUnlocked) {
                          const peeking = peekDayId === session.id;
                          const peekId = `day-peek-${session.id}`;
                          return (
                            <li key={session.id}>
                              <button
                                type="button"
                                onClick={() => setPeekDayId(peeking ? null : session.id)}
                                aria-expanded={peeking}
                                aria-controls={peeking ? peekId : undefined}
                                className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-surface ${focusRing}`}
                              >
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border-warm bg-surface text-stone-muted">
                                  <LockIcon className="h-3.5 w-3.5" />
                                </span>
                                <span className="min-w-0 flex-1 opacity-70">
                                  <span className="block text-sm font-medium text-charcoal">
                                    Day {session.dayNumber}: {session.title}
                                    <span className="sr-only"> (not open yet)</span>
                                  </span>
                                  <span className="block text-xs text-stone-muted">
                                    {session.scripture.reference}
                                  </span>
                                </span>
                              </button>
                              {peeking && (
                                <div
                                  id={peekId}
                                  className="mb-1 ml-12 flex flex-wrap items-center justify-between gap-x-3 rounded-xl bg-surface/70 pl-3 pr-1"
                                >
                                  <span className="py-2 text-xs text-stone-muted">{dayLockReason}.</span>
                                  <button
                                    type="button"
                                    onClick={() => onStartSession(session)}
                                    className={`inline-flex min-h-[48px] items-center rounded-lg px-2 text-xs font-medium text-sage underline decoration-sage/40 underline-offset-4 transition-colors hover:text-sage-dark ${focusRing}`}
                                  >
                                    Pray it now
                                  </button>
                                </div>
                              )}
                            </li>
                          );
                        }

                        return (
                          <li key={session.id}>
                            <button
                              type="button"
                              onClick={() => onStartSession(session)}
                              className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-surface ${focusRing} ${
                                isNext ? 'bg-sage-soft/50' : ''
                              }`}
                            >
                              <span
                                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-medium ${
                                  done
                                    ? 'bg-sage-soft text-sage'
                                    : 'border border-border-warm bg-paper text-stone-muted'
                                }`}
                              >
                                {done ? <CheckIcon /> : session.dayNumber}
                                {done && <span className="sr-only">Prayed: </span>}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block text-sm font-medium text-charcoal">
                                  Day {session.dayNumber}: {session.title}
                                </span>
                                <span className="block text-xs text-stone-muted">
                                  {session.scripture.reference}
                                  {progress.reflections[session.id]?.note ? ' · Note saved' : ''}
                                </span>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Quiet cumulative line, only once there is something to show */}
      {daysInStillness > 0 && (
        <div className="mt-6">
          <button
            type="button"
            onClick={() => {
              setShowDataOptions((prev) => !prev);
              setConfirmClear(false);
            }}
            aria-expanded={showDataOptions}
            className={`inline-flex min-h-[48px] items-center gap-2 px-1 text-xs font-medium text-stone-muted transition-colors hover:text-charcoal ${focusRing}`}
          >
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-sage" aria-hidden="true" />
            {daysInStillness === 1 ? '1 day in stillness' : `${daysInStillness} days in stillness`}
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
                    className={`inline-flex min-h-[48px] items-center rounded-xl px-1 text-xs font-medium text-stone-muted underline decoration-border-warm underline-offset-4 transition-colors hover:text-charcoal ${focusRing}`}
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
      )}

      <footer className="mt-8 flex items-center justify-between gap-4 pt-2 text-xs text-stone-muted">
        <span>No hurry. Pick up whenever you return.</span>
        <button
          type="button"
          onClick={onOpenWebsite}
          className={`inline-flex min-h-[48px] shrink-0 items-center rounded-xl px-2 font-medium text-charcoal underline decoration-border-warm underline-offset-4 transition-colors hover:bg-surface ${focusRing}`}
        >
          Home
        </button>
      </footer>
    </main>
  );
}
