import type { PrayerSession } from '../types/prayer';

interface RightNowScreenProps {
  resets: PrayerSession[];
  themes: PrayerSession[];
  completedSessionIds: string[];
  onSelectSession: (session: PrayerSession) => void;
  onBackToToday: () => void;
}

export function RightNowScreen({
  resets,
  themes,
  completedSessionIds,
  onSelectSession,
  onBackToToday,
}: RightNowScreenProps) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between px-6 pt-8 pb-8">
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

        <section className="mt-5">
          <p className="text-xs font-medium tracking-widest uppercase text-stone-muted">
            3-minute resets
          </p>
          <h1 className="mt-2 font-serif text-[2rem] leading-tight font-normal tracking-tight text-charcoal">
            Right Now
          </h1>
          <p className="mt-2 text-base leading-relaxed text-stone-muted">
            Meet God in the middle of what you feel, anchored in one verse of Scripture.
          </p>
        </section>

        {/* Core 3 short reset cards */}
        <section aria-label="Right Now reset options" className="mt-6 space-y-3.5">
          {resets.map((session) => {
            const hasPausedBefore = completedSessionIds.includes(session.id);
            return (
              <button
                key={session.id}
                type="button"
                onClick={() => onSelectSession(session)}
                className="group flex min-h-[96px] w-full flex-col justify-between rounded-2xl border border-border-warm bg-card p-5 text-left shadow-[0_1px_2px_rgba(35,34,32,0.04)] transition-colors hover:border-sage/50 hover:bg-surface/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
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
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-stone-muted">
                    {hasPausedBefore && (
                      <svg
                        className="h-4 w-4 text-sage"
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
                    3 min
                    <svg
                      className="h-4 w-4 text-stone-muted transition-transform group-hover:translate-x-0.5"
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
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-stone-muted">
                  {session.focus}
                </p>
              </button>
            );
          })}
        </section>

        {/* Scripture for Every Moment — Playable Themes */}
        <section aria-label="Scripture for Every Moment themes" className="mt-9">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-serif text-xl font-normal text-charcoal">
              Scripture for Every Moment
            </h2>
            <span className="text-xs text-stone-muted">BSB</span>
          </div>
          <p className="mt-1 text-sm leading-relaxed text-stone-muted">
            Choose a theme to meditate on a single verse and respond in prayer.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3">
            {themes.map((theme) => {
              const hasPausedBefore = completedSessionIds.includes(theme.id);
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onSelectSession(theme)}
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
        Every session can be adjusted to 3, 5, or 10 minutes inside the player.
      </footer>
    </main>
  );
}
