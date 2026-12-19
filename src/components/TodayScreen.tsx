import { useMemo, useState } from 'react';
import { getRollingDateKeys } from '../lib/storage';
import type { PrayerProgress, PrayerSession } from '../types/prayer';

interface TodayScreenProps {
  courseTitle: string;
  foundations: PrayerSession[];
  nextSession: PrayerSession;
  progress: PrayerProgress;
  onStartSession: (session: PrayerSession) => void;
  onOpenRightNow: () => void;
  onOpenWebsite: () => void;
}

export function TodayScreen({
  courseTitle,
  foundations,
  nextSession,
  progress,
  onStartSession,
  onOpenRightNow,
  onOpenWebsite,
}: TodayScreenProps) {
  const [showAllDays, setShowAllDays] = useState(false);

  const completedCount = foundations.filter((s) =>
    progress.completedSessionIds.includes(s.id)
  ).length;
  const daysPaused = progress.pausedDates.length;
  const allComplete = completedCount === foundations.length;

  const rolling28 = useMemo(() => getRollingDateKeys(28), []);
  const pausedSet = useMemo(() => new Set(progress.pausedDates), [progress.pausedDates]);
  const pausedInLast28 = useMemo(
    () => rolling28.filter((key) => pausedSet.has(key)).length,
    [rolling28, pausedSet]
  );

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between px-6 pt-10 pb-8">
      <div>
        {/* Top grace-based header */}
        <header className="flex items-center justify-between gap-4">
          <p className="text-xs font-medium tracking-widest uppercase text-stone-muted">
            {courseTitle}
          </p>
          <span
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-surface px-3 py-1 text-xs font-medium text-charcoal"
            aria-label={`Days paused: ${daysPaused}`}
          >
            <span
              className="inline-block h-2 w-2 rounded-full bg-sage"
              aria-hidden="true"
            />
            Days paused: {daysPaused}
          </span>
        </header>

        {/* Calm greeting */}
        <section className="mt-8">
          <h1 className="font-serif text-[2rem] leading-tight font-normal tracking-tight text-charcoal">
            Take five quiet minutes
          </h1>
          <p className="mt-2.5 text-base leading-relaxed text-stone-muted">
            {allComplete
              ? 'You have walked through all ten foundations. Revisit any quiet session whenever you wish.'
              : daysPaused > 0
                ? 'Welcome back. Yesterday can stay behind you—begin calmly right where you are.'
                : 'One unhurried step at a time. Meditate on a single verse and respond in prayer.'}
          </p>
        </section>

        {/* Next session card */}
        <section
          aria-label="Next foundation session"
          className="mt-7 rounded-2xl border border-border-warm bg-card p-6 shadow-[0_1px_2px_rgba(35,34,32,0.04)]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase text-sage">
              Day {nextSession.dayNumber} of {foundations.length}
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
              {nextSession.scripture.reference} · {progress.preferredDurationMin} min
            </span>
          </div>

          <h2 className="mt-3 font-serif text-2xl leading-snug font-normal text-charcoal">
            {nextSession.title}
          </h2>

          <p className="mt-2.5 text-base leading-relaxed text-stone-muted">
            {nextSession.focus}
          </p>

          {/* Single primary action on Today */}
          <button
            type="button"
            onClick={() => onStartSession(nextSession)}
            className="mt-6 flex min-h-[52px] w-full items-center justify-center rounded-xl bg-sage px-5 py-3 text-base font-medium text-white transition-colors hover:bg-sage-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
          >
            Start
          </button>
        </section>

        {/* Subtle navigation links */}
        <nav aria-label="Course navigation" className="mt-6 space-y-2">
          <button
            type="button"
            onClick={() => setShowAllDays((prev) => !prev)}
            aria-expanded={showAllDays}
            aria-controls="days-list"
            className="flex min-h-[48px] w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-medium text-charcoal transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
          >
            <span>
              Browse Days 1–10{' '}
              <span className="font-normal text-stone-muted">
                ({completedCount} of {foundations.length} completed)
              </span>
            </span>
            <svg
              className={`h-5 w-5 text-stone-muted transition-transform duration-200 ${
                showAllDays ? 'rotate-180' : ''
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

          {showAllDays && (
            <ol
              id="days-list"
              className="space-y-1.5 rounded-2xl border border-border-warm bg-card p-2"
            >
              {foundations.map((session) => {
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
                            <svg
                              className="h-4 w-4"
                              viewBox="0 0 20 20"
                              fill="currentColor"
                            >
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
                            {progress.reflections[session.id]?.note
                              ? ` · Prayer saved`
                              : ''}
                          </span>
                        </div>
                      </div>
                      <span className="shrink-0 text-xs text-stone-muted">
                        {isDone ? 'Completed' : isNext ? 'Next' : ''}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}

          <button
            type="button"
            onClick={onOpenRightNow}
            className="flex min-h-[48px] w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-medium text-charcoal transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
          >
            <span>
              Right Now &amp; Themes{' '}
              <span className="font-normal text-stone-muted">
                — Scripture for every moment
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
        </nav>

        {/* Rolling 28-Day Sabbath-Aware Rhythm (zero streaks) */}
        <section
          aria-label="Rolling 28-day rhythm"
          className="mt-6 rounded-2xl border border-border-warm bg-card/70 px-4 py-3.5"
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-charcoal">28-day grace rhythm</span>
            <span className="text-stone-muted tabular-nums">
              {pausedInLast28} of 28 days paused
            </span>
          </div>
          <div className="mt-2.5 grid grid-cols-14 gap-1.5" aria-hidden="true">
            {rolling28.map((dateKey, index) => {
              const paused = pausedSet.has(dateKey);
              const isToday = index === rolling28.length - 1;
              return (
                <span
                  key={dateKey}
                  className={`h-2.5 w-full rounded-full ${
                    paused
                      ? 'bg-sage'
                      : isToday
                        ? 'border border-sage/60 bg-sage-soft'
                        : 'bg-surface'
                  }`}
                />
              );
            })}
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-stone-muted">
            Aim softly for five days a week. Rest and Sabbath days belong in a faithful rhythm.
          </p>
        </section>
      </div>

      <footer className="mt-6 flex items-center justify-between gap-4 pt-2 text-xs text-stone-muted">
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
