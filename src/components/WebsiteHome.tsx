import type { PrayerSession, UpcomingTheme } from '../types/prayer';

interface WebsiteHomeProps {
  courseTitle: string;
  foundations: PrayerSession[];
  rightNow: PrayerSession[];
  upcomingThemes: UpcomingTheme[];
  completedCount: number;
  onOpenApp: () => void;
  onStartSession: (session: PrayerSession) => void;
}

const PRINCIPLES = [
  {
    title: 'Active 6-breaths-per-minute cadence',
    body: 'Each session includes a gentle ten-second visual breathing ring (~4.5s inhale, ~5.5s exhale) grounded in cardiovascular research on slow rhythmic prayer—supporting active prayer rather than passive background audio.',
  },
  {
    title: 'Scripture-anchored, never mind-emptying',
    body: 'Designed as relational Christian prayer before God rather than secular open-awareness or syncretistic "empty your mind" prompts. Any future Scripture additions use the public-domain Berean Standard Bible (BSB).',
  },
  {
    title: 'Trauma-safe & scrupulosity-aware',
    body: 'Includes an Open-Eyes visual anchor, a discreet 5-Sounds Grounding drawer, "offer it once & rest" phrasing for anxious consciences, and zero AI reassurance chatbots.',
  },
  {
    title: 'Grace over fragile streaks',
    body: 'Replaces punitive streak counters with a rolling 28-day Sabbath-aware rhythm and gentle checkmarks—honoring rest days and welcoming you back calmly whenever you return.',
  },
];

export function WebsiteHome({
  courseTitle,
  foundations,
  rightNow,
  upcomingThemes,
  completedCount,
  onOpenApp,
  onStartSession,
}: WebsiteHomeProps) {
  return (
    <div className="min-h-dvh bg-paper text-charcoal">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-border-warm/80 bg-paper/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-6 py-3">
          <a
            href="#top"
            className="inline-flex min-h-[48px] items-center font-serif text-lg tracking-tight text-charcoal"
          >
            {courseTitle}
          </a>

          <nav aria-label="Website sections" className="hidden items-center gap-6 md:flex">
            <a
              href="#approach"
              className="inline-flex min-h-[48px] items-center text-sm font-medium text-stone-muted transition-colors hover:text-charcoal"
            >
              Approach
            </a>
            <a
              href="#curriculum"
              className="inline-flex min-h-[48px] items-center text-sm font-medium text-stone-muted transition-colors hover:text-charcoal"
            >
              10-Day Path
            </a>
            <a
              href="#themes"
              className="inline-flex min-h-[48px] items-center text-sm font-medium text-stone-muted transition-colors hover:text-charcoal"
            >
              Upcoming Themes
            </a>
          </nav>

          <button
            type="button"
            onClick={onOpenApp}
            className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-xl bg-sage px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-sage-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
          >
            Open App
          </button>
        </div>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="mx-auto max-w-4xl px-6 pt-16 pb-16 sm:pt-24 sm:pb-20">
          <p className="text-xs font-semibold tracking-widest uppercase text-sage">
            Minimal Christian prayer prototype
          </p>
          <h1 className="mt-4 max-w-2xl font-serif text-4xl leading-[1.15] font-normal tracking-tight text-charcoal sm:text-5xl">
            A quiet, unhurried path into Christian prayer.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-stone-muted">
            Built like a calm ten-day foundation—not a devotional feed, social network, or
            guilt-driven habit tracker. Five quiet minutes a day, grounded in historic Christian
            prayer and behavioral research.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onOpenApp}
              className="inline-flex min-h-[52px] items-center justify-center rounded-xl bg-sage px-6 py-3 text-base font-medium text-white transition-colors hover:bg-sage-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
            >
              {completedCount > 0 ? 'Continue your quiet rhythm' : 'Take five quiet minutes'}
            </button>
            <a
              href="#approach"
              className="inline-flex min-h-[52px] items-center justify-center rounded-xl border border-border-warm bg-card px-6 py-3 text-base font-medium text-charcoal transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
            >
              Read our approach
            </a>
          </div>

          <p className="mt-6 text-xs text-stone-muted">
            Runs privately in your browser · No accounts, tracking, or external servers.
          </p>
        </section>

        {/* Evidence-Based Approach */}
        <section
          id="approach"
          className="border-t border-border-warm/80 bg-card/55 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-4xl px-6">
            <p className="text-xs font-semibold tracking-widest uppercase text-sage">
              Evidence-based design
            </p>
            <h2 className="mt-3 max-w-2xl font-serif text-3xl leading-snug font-normal text-charcoal">
              Designed for real nervous systems and honest faith.
            </h2>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-stone-muted">
              Most prayer and mindfulness apps overwhelm beginners with sprawling catalogs or
              fragile streaks. This prototype stays intentionally small—three calm screens shaped
              by physiology, pastoral care, and trauma-informed guardrails.
            </p>

            <div className="mt-10 grid gap-5 sm:grid-cols-2">
              {PRINCIPLES.map((item) => (
                <article
                  key={item.title}
                  className="rounded-2xl border border-border-warm bg-card p-6 shadow-[0_1px_2px_rgba(35,34,32,0.03)]"
                >
                  <h3 className="font-serif text-xl font-normal text-charcoal">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-stone-muted">
                    {item.body}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 10-Day Curriculum + Right Now Resets */}
        <section id="curriculum" className="border-t border-border-warm/80 py-16 sm:py-20">
          <div className="mx-auto max-w-4xl px-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold tracking-widest uppercase text-sage">
                  Available now
                </p>
                <h2 className="mt-3 font-serif text-3xl leading-snug font-normal text-charcoal">
                  {courseTitle}
                </h2>
                <p className="mt-2 max-w-xl text-base leading-relaxed text-stone-muted">
                  Ten sequential sessions you can scale to 3, 5, or 10 minutes, plus three
                  immediate resets for heavy moments.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenApp}
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-xl border border-border-warm bg-card px-5 py-2.5 text-sm font-medium text-charcoal transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
              >
                Open Today view
              </button>
            </div>

            {/* 10 Days grid */}
            <ol className="mt-8 grid gap-3 sm:grid-cols-2">
              {foundations.map((session) => (
                <li key={session.id}>
                  <button
                    type="button"
                    onClick={() => onStartSession(session)}
                    className="flex min-h-[84px] w-full flex-col justify-between rounded-2xl border border-border-warm bg-card p-4 text-left transition-colors hover:border-sage/50 hover:bg-surface/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-xs font-semibold tracking-wider uppercase text-sage">
                        Day {session.dayNumber}
                      </span>
                      <span className="text-xs text-stone-muted">3 · 5 · 10 min</span>
                    </div>
                    <h3 className="mt-1.5 font-serif text-lg font-normal text-charcoal">
                      {session.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-stone-muted">
                      {session.focus}
                    </p>
                  </button>
                </li>
              ))}
            </ol>

            {/* 3 Right Now Resets */}
            <div className="mt-12">
              <p className="text-xs font-semibold tracking-widest uppercase text-stone-muted">
                Right Now · 3-minute resets
              </p>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {rightNow.map((session) => (
                  <button
                    key={session.id}
                    type="button"
                    onClick={() => onStartSession(session)}
                    className="flex min-h-[112px] flex-col justify-between rounded-2xl border border-border-warm bg-card p-5 text-left transition-colors hover:border-sage/50 hover:bg-surface/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <h3 className="font-serif text-xl font-normal text-charcoal">
                        {session.title}
                      </h3>
                      <span className="text-xs font-medium text-sage">3 min</span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-stone-muted">
                      {session.focus}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Future Thematic Journeys Roadmap */}
        <section
          id="themes"
          className="border-t border-border-warm/80 bg-card/55 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-4xl px-6">
            <p className="text-xs font-semibold tracking-widest uppercase text-sage">
              Growing gently by theme
            </p>
            <h2 className="mt-3 max-w-2xl font-serif text-3xl leading-snug font-normal text-charcoal">
              Upcoming themed paths for every season.
            </h2>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-stone-muted">
              Once the ten-day foundation is steady, modular thematic series will plug into the
              exact same calm player—so you can walk through joy, grief, depression, or forgiveness
              at your own pace without clutter.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {upcomingThemes.map((theme) => (
                <article
                  key={theme.id}
                  className="flex flex-col justify-between rounded-2xl border border-border-warm bg-card p-6"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="font-serif text-xl font-normal text-charcoal">
                        {theme.title}
                      </h3>
                      <span className="shrink-0 rounded-full bg-surface px-2.5 py-1 text-[11px] font-medium text-stone-muted">
                        Planned
                      </span>
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-stone-muted">
                      {theme.summary}
                    </p>
                  </div>
                  <p className="mt-4 text-xs font-medium text-sage">{theme.cadenceNote}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Honest Boundaries & Final CTA */}
        <section className="border-t border-border-warm/80 py-16 sm:py-20">
          <div className="mx-auto max-w-4xl px-6">
            <div className="rounded-2xl border border-border-warm bg-card p-7 sm:p-10">
              <h2 className="font-serif text-2xl leading-snug font-normal text-charcoal sm:text-3xl">
                Ready for five quiet minutes?
              </h2>
              <p className="mt-3 max-w-xl text-base leading-relaxed text-stone-muted">
                Begin Day 1 right in your browser—complete with a 6-breaths-per-minute visual
                pacer, soft ambient rain, and local-only reflection notes.
              </p>

              <div className="mt-6">
                <button
                  type="button"
                  onClick={onOpenApp}
                  className="inline-flex min-h-[52px] items-center justify-center rounded-xl bg-sage px-6 py-3 text-base font-medium text-white transition-colors hover:bg-sage-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
                >
                  Open the Prayer App
                </button>
              </div>

              <p className="mt-6 border-t border-border-warm pt-5 text-xs leading-relaxed text-stone-muted">
                <strong className="font-semibold text-charcoal">Honest boundaries:</strong> This
                prototype supports everyday Christian prayer rhythms and is not a substitute for
                medical care, ERP for OCD, or trauma therapy. If you are carrying severe distress
                in the US, call or text <strong className="font-semibold text-charcoal">988</strong>{' '}
                anytime for free, confidential support.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border-warm/80 py-8">
        <div className="mx-auto flex max-w-4xl flex-col items-start justify-between gap-2 px-6 text-xs text-stone-muted sm:flex-row sm:items-center">
          <span>{courseTitle} · Static V1 prototype</span>
          <span>No accounts · No analytics · Local storage only</span>
        </div>
      </footer>
    </div>
  );
}
