import { useState } from 'react';
import type { PrayerProgress, PrayerSession } from '../types/prayer';

interface TodayScreenProps {
  courseTitle: string;
  foundations: PrayerSession[];
  nextSession: PrayerSession;
  progress: PrayerProgress;
  onStartSession: (session: PrayerSession) => void;
  onOpenRightNow: () => void;
  onOpenWebsite: () => void;
  onClearData: () => void;
}

export function TodayScreen({
  courseTitle,
  foundations,
  nextSession,
  progress,
  onStartSession,
  onOpenRightNow,
  onOpenWebsite,
  onClearData,
}: TodayScreenProps) {
  const [showAllDays, setShowAllDays] = useState(false);
  const [showDataOptions, setShowDataOptions] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const completedCount = foundations.filter((s) =>
    progress.completedSessionIds.includes(s.id)
  ).length;
  const daysInStillness = progress.pausedDates.length;
  const allComplete = completedCount === foundations.length;

  const stillnessLabel =
    daysInStillness === 1
      ? '1 day in stillness'
      : `${daysInStillness} days in stillness`;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between px-6 pt-12 pb-8">
      <div>
        {/* Calm Header */}
        <header className="flex items-center justify-between gap-4">
          <p className="text-xs font-medium tracking-widest uppercase text-stone-muted">
            {courseTitle}
          </p>
        </header>

        {/* Quiet Greeting */}
        <section className="mt-10">
          <h1 className="font-serif text-[2.1rem] leading-tight font-normal tracking-tight text-charcoal">
            Take five quiet minutes
          </h1>
          <p className="mt-3 text-base leading-relaxed text-stone-muted">
            {allComplete
              ? 'You have walked through all ten foundations. Revisit any quiet session whenever you wish.'
              : 'One unhurried step at a time. Meditate on a single verse and respond in prayer.'}
          </p>
        </section>

        {/* Single Hero Focal Point: Today's Curriculum Card */}
        <section
          aria-label="Next foundation session"
          className="mt-8 rounded-2xl border border-border-warm bg-card p-6 shadow-[0_1px_3px_rgba(35,34,32,0.04)]"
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

          {/* One calm primary Begin button */}
          <button
            type="button"
            onClick={() => onStartSession(nextSession)}
            className="mt-6 flex min-h-[52px] w-full items-center justify-center rounded-xl bg-sage px-5 py-3 text-base font-medium text-white transition-colors hover:bg-sage-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
          >
            Begin
          </button>
        </section>

        {/* Quiet Secondary Links */}
        <nav aria-label="Course navigation" className="mt-7 space-y-1.5">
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
                ({completedCount} of {foundations.length})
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

      <footer className="mt-10 flex items-center justify-between gap-4 pt-2 text-xs text-stone-muted">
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
