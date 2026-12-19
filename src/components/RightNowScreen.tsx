import type { PrayerSession } from '../types/prayer';

interface RightNowScreenProps {
  resets: PrayerSession[];
  themes: PrayerSession[];
  completedSessionIds: string[];
  onSelectUrgentReset: (session: PrayerSession) => void;
  onSelectSeasonTheme: (session: PrayerSession) => void;
  onBackToToday: () => void;
}

export function RightNowScreen({
  resets,
  themes,
  completedSessionIds,
  onSelectUrgentReset,
  onSelectSeasonTheme,
  onBackToToday,
}: RightNowScreenProps) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between px-6 pt-8 pb-10">
      <div>
        <header className="flex items-center">
          <button
            type="button"
            onClick={onBackToToday}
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
            Today
          </button>
        </header>

        {/* Urgent Triage Zone: single-tap immediate launch */}
        <section aria-labelledby="right-now-heading" className="mt-5">
          <p className="text-xs font-semibold tracking-widest uppercase text-sage">
            Right now · immediate start
          </p>
          <h1
            id="right-now-heading"
            className="mt-2 font-serif text-[2rem] leading-tight font-normal tracking-tight text-charcoal"
          >
            Need 3 minutes right now?
          </h1>
          <p className="mt-2 text-base leading-relaxed text-stone-muted">
            Tap once to begin immediately—no setup needed.
          </p>

          <div className="mt-6 space-y-3.5">
            {resets.map((session) => (
              <button
                key={session.id}
                type="button"
                onClick={() => onSelectUrgentReset(session)}
                className="group flex min-h-[104px] w-full flex-col justify-between rounded-2xl border border-sage/30 bg-card p-5 text-left shadow-[0_1px_3px_rgba(35,34,32,0.05)] transition-colors hover:border-sage hover:bg-sage-soft/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <div>
                    <h2 className="font-serif text-xl font-normal text-charcoal">
                      {session.title}
                    </h2>
                    <span className="text-xs font-medium text-sage">
                      {session.scripture.reference}
                    </span>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-sage-soft px-3 py-1 text-xs font-medium text-sage">
                    Begin · 3 min
                  </span>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-stone-muted">
                  {session.focus}
                </p>
              </button>
            ))}
          </div>
        </section>

        {/* Clear Visual Divider Separating Acute Triage from Slower Browsing */}
        <hr className="my-10 border-border-warm" />

        {/* Slower Reflective Zone: Pray through a season */}
        <section aria-labelledby="seasons-heading">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-xs font-semibold tracking-widest uppercase text-stone-muted">
              Slower browsing
            </p>
            <span className="text-xs text-stone-muted">BSB</span>
          </div>
          <h2
            id="seasons-heading"
            className="mt-2 font-serif text-2xl leading-snug font-normal text-charcoal"
          >
            Pray through a season
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-stone-muted">
            When you have a quiet moment to linger with a single verse of Scripture.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3">
            {themes.map((theme) => {
              const hasPausedBefore = completedSessionIds.includes(theme.id);
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onSelectSeasonTheme(theme)}
                  className="flex min-h-[84px] flex-col justify-between rounded-2xl border border-border-warm bg-card p-4 text-left shadow-[0_1px_2px_rgba(35,34,32,0.03)] transition-colors hover:border-sage/50 hover:bg-surface/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
                >
                  <div className="flex w-full items-center justify-between gap-1.5">
                    <span className="font-serif text-base font-normal text-charcoal">
                      {theme.title}
                    </span>
                    {hasPausedBefore && (
                      <svg
                        className="h-4 w-4 shrink-0 text-sage"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        aria-label="Completed before"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.704 5.29a1 1 0 0 1 .006 1.414l-7.2 7.25a1 1 0 0 1-1.42 0l-3.3-3.32a1 1 0 1 1 1.42-1.41l2.59 2.606 6.49-6.535a1 1 0 0 1 1.414-.005Z"
                          clipRule="evenodd"
                        />
                      </svg>
                    )}
                  </div>
                  <span className="mt-2 text-xs font-medium text-sage">
                    {theme.scripture.reference}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      <footer className="mt-10 pt-4 text-center text-xs text-stone-muted">
        Adjust length, breathing pace, or audio anytime in Session Options.
      </footer>
    </main>
  );
}
