import { MOMENT_GROUPS, MOMENT_THEMES, MOMENT_VERSE_COUNT } from '../lib/moments';
import type { PrayerSession, PrayerTrack } from '../types/prayer';

interface WebsiteHomeProps {
  courseTitle: string;
  tracks: PrayerTrack[];
  rightNow: PrayerSession[];
  completedCount: number;
  onOpenApp: () => void;
  onStartSession: (session: PrayerSession) => void;
  onOpenTrack: (track: PrayerTrack) => void;
  onOpenMoment: (themeId: string) => void;
}

const PRINCIPLES = [
  {
    title: 'Meditate on God’s Word, never empty silence',
    body: 'Every session moves gently from Settle to Sit to Respond—anchoring your attention in verbatim public-domain Berean Standard Bible (BSB) Scripture with spoken guidance and a soft chapel hymn pad.',
  },
  {
    title: 'Five progressive prayer paths',
    body: 'Begin with ten Foundations days, then grow gently through Breath Prayer, Lectio Divina (Psalm 23), Evening Ignatian Examen, and Practicing Silence—suggested in order, never locked.',
  },
  {
    title: 'Trauma-informed & gentle on anxious consciences',
    body: 'Includes hold-free breathing defaults, an Open-Eyes visual anchor, a persistent Grounding guide, "offer prayer once & rest" framing without guilt or repetition, and zero AI reassurance chatbots.',
  },
  {
    title: 'Grace over fragile streaks',
    body: 'Replaces punitive streak counters and scorecards with a single quiet running total ("days in stillness")—honoring Sabbath rest and welcoming you back calmly whenever you return.',
  },
];

export function WebsiteHome({
  courseTitle,
  tracks,
  rightNow,
  completedCount,
  onOpenApp,
  onStartSession,
  onOpenTrack,
  onOpenMoment,
}: WebsiteHomeProps) {
  const foundations = tracks[0]?.sessions ?? [];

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
              href="#tracks"
              className="inline-flex min-h-[48px] items-center text-sm font-medium text-stone-muted transition-colors hover:text-charcoal"
            >
              5 Tracks
            </a>
            <a
              href="#themes"
              className="inline-flex min-h-[48px] items-center text-sm font-medium text-stone-muted transition-colors hover:text-charcoal"
            >
              Every moment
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
            Five progressive tracks—from ten Foundations days through Breath Prayer, Lectio
            Divina, Evening Examen, and Practicing Silence—plus Today&rsquo;s verse through the
            church year, 3-minute resets, and Scripture for every moment. No feeds, no accounts,
            no streaks.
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
              href="#tracks"
              className="inline-flex min-h-[52px] items-center justify-center rounded-xl border border-border-warm bg-card px-6 py-3 text-base font-medium text-charcoal transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
            >
              Explore the 5 tracks
            </a>
          </div>

          <p className="mt-6 text-xs text-stone-muted">
            Runs privately in your browser · Berean Standard Bible (BSB) · No accounts or tracking.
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
              by Scripture, physiology, and trauma-informed guardrails.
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

        {/* 5 Progressive Tracks */}
        <section id="tracks" className="border-t border-border-warm/80 py-16 sm:py-20">
          <div className="mx-auto max-w-4xl px-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold tracking-widest uppercase text-sage">
                  Suggested order · never locked
                </p>
                <h2 className="mt-3 font-serif text-3xl leading-snug font-normal text-charcoal">
                  Five paths into quiet prayer
                </h2>
                <p className="mt-2 max-w-xl text-base leading-relaxed text-stone-muted">
                  Walk through each track at your own pace—every session scales to 3, 5, or 10
                  minutes and opens with a single calm focal point.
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

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {tracks.map((track) => (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onOpenTrack(track)}
                  className="flex min-h-[124px] flex-col justify-between rounded-2xl border border-border-warm bg-card p-5 text-left transition-colors hover:border-sage/50 hover:bg-surface/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-xs font-semibold tracking-wider uppercase text-sage">
                      Track {track.order}
                      {track.eveningSuggested ? ' · Evening' : ''}
                    </span>
                    <span className="text-xs font-medium text-stone-muted">
                      {track.sessions.length} days · {track.defaultDurationMin} min
                    </span>
                  </div>
                  <h3 className="mt-2 font-serif text-xl font-normal text-charcoal">
                    {track.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-stone-muted">
                    {track.tagline}
                  </p>
                </button>
              ))}
            </div>

            {/* Track 1 Foundations preview */}
            <div className="mt-12">
              <p className="text-xs font-semibold tracking-widest uppercase text-stone-muted">
                Track 1 · {courseTitle}
              </p>
              <ol className="mt-4 grid gap-3 sm:grid-cols-2">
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
                        <span className="text-xs font-medium text-stone-muted">
                          {session.scripture.reference}
                        </span>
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
            </div>

            {/* 3 Right Now Resets */}
            <div className="mt-12">
              <p className="text-xs font-semibold tracking-widest uppercase text-stone-muted">
                Right Now · 3-minute immediate resets
              </p>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {rightNow.map((session) => (
                  <button
                    key={session.id}
                    type="button"
                    onClick={() => onStartSession(session)}
                    className="flex min-h-[116px] flex-col justify-between rounded-2xl border border-border-warm bg-card p-5 text-left transition-colors hover:border-sage/50 hover:bg-surface/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <h3 className="font-serif text-xl font-normal text-charcoal">
                        {session.title}
                      </h3>
                      <span className="text-xs font-medium text-sage">
                        {session.scripture.reference}
                      </span>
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

        {/* Scripture for Every Moment: themes in four groups, each opening a page of verses */}
        <section
          id="themes"
          className="border-t border-border-warm/80 bg-card/55 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-4xl px-6">
            <p className="text-xs font-semibold tracking-widest uppercase text-sage">
              Scripture for every moment
            </p>
            <h2 className="mt-3 max-w-2xl font-serif text-3xl leading-snug font-normal text-charcoal">
              Pray what you&rsquo;re carrying.
            </h2>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-stone-muted">
              {MOMENT_THEMES.length} moments of life, from joy to grief to growing older, with{' '}
              {MOMENT_VERSE_COUNT} Berean Standard Bible verses to pray slowly. Read and rest,
              breathe a few words, stay with one word, or sit in silence. Verses that are often
              misread come with a short note on their context.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {MOMENT_GROUPS.map((group) => (
                <div key={group.id} className="rounded-2xl border border-border-warm bg-card p-6">
                  <h3
                    id={`site-moment-group-${group.id}`}
                    className="text-xs font-semibold tracking-wider uppercase text-stone-muted"
                  >
                    {group.title}
                  </h3>
                  <ul aria-labelledby={`site-moment-group-${group.id}`} className="mt-2 divide-y divide-border-warm/70">
                    {group.themes.map((theme) => (
                      <li key={theme.id}>
                        <button
                          type="button"
                          onClick={() => onOpenMoment(theme.id)}
                          className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-lg py-3 text-left transition-colors hover:text-sage focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
                        >
                          <span>
                            <span className="block font-serif text-lg font-normal text-charcoal">
                              {theme.title}
                            </span>
                            <span className="block text-sm leading-snug text-stone-muted">
                              {theme.line}
                            </span>
                          </span>
                          <span className="shrink-0 text-xs font-medium text-sage">
                            {theme.verses.length} verses
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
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
                Begin Track 1 or pick any path right in your browser—complete with a spoken guide,
                ambient hymn pad, selectable breathing rhythms, and private closing prayer.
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
          <span>{courseTitle} · Berean Standard Bible (BSB, Public Domain)</span>
          <span>No accounts · No analytics · Local storage only</span>
        </div>
      </footer>
    </div>
  );
}
