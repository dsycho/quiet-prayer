import { useState } from 'react';
import { MOMENT_GROUPS, MOMENT_THEMES, MOMENT_VERSE_COUNT } from '../lib/moments';
import {
  getSessionLockReason,
  getTrackLockReason,
  isSessionUnlocked,
  isTrackCompleted,
  isTrackUnlocked,
} from '../lib/progression';
import type { PrayerSession, PrayerTrack } from '../types/prayer';

interface WebsiteHomeProps {
  courseTitle: string;
  tracks: PrayerTrack[];
  rightNow: PrayerSession[];
  completedSessionIds: string[];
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
    title: 'Five prayer paths, one day at a time',
    body: 'Begin with ten Foundations days, then choose your next path: Breath Prayer, Lectio Divina (Psalm 23), the evening Ignatian Examen, or Practicing Silence. Today’s verse and Scripture for every moment are always open.',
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

const LockIcon = ({ className = 'h-3.5 w-3.5' }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 20 20"
    fill="currentColor"
    aria-hidden="true"
  >
    <path
      fillRule="evenodd"
      d="M10 2a4 4 0 0 0-4 4v2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1V6a4 4 0 0 0-4-4Zm2.5 6V6a2.5 2.5 0 0 0-5 0v2h5Z"
      clipRule="evenodd"
    />
  </svg>
);

const CheckIcon = ({ className = 'h-3.5 w-3.5' }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 20 20"
    fill="currentColor"
    aria-hidden="true"
  >
    <path
      fillRule="evenodd"
      d="M16.704 5.29a1 1 0 0 1 .006 1.414l-7.2 7.25a1 1 0 0 1-1.42 0l-3.3-3.32a1 1 0 1 1 1.42-1.41l2.59 2.606 6.49-6.535a1 1 0 0 1 1.414-.005Z"
      clipRule="evenodd"
    />
  </svg>
);

export function WebsiteHome({
  courseTitle,
  tracks,
  rightNow,
  completedSessionIds,
  completedCount,
  onOpenApp,
  onStartSession,
  onOpenTrack,
  onOpenMoment,
}: WebsiteHomeProps) {
  const [expandedTrackId, setExpandedTrackId] = useState<string | null>(null);
  const [peekDayId, setPeekDayId] = useState<string | null>(null);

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
              fragile streaks. This prototype stays intentionally small—shaped by Scripture,
              physiology, and trauma-informed guardrails.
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

        {/* 5 Progressive Tracks — Click any track to inspect its contents */}
        <section id="tracks" className="border-t border-border-warm/80 py-16 sm:py-20">
          <div className="mx-auto max-w-4xl px-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold tracking-widest uppercase text-sage">
                  Foundations first · then any path
                </p>
                <h2 className="mt-3 font-serif text-3xl leading-snug font-normal text-charcoal">
                  Five paths into quiet prayer
                </h2>
                <p className="mt-2 max-w-xl text-base leading-relaxed text-stone-muted">
                  Select a track to see its days and Scripture. Begin with Foundations; after that,
                  choose any path. Days open one at a time.
                </p>
              </div>
            </div>

            <div className="mt-8 space-y-3">
              {tracks.map((track) => {
                const unlocked = isTrackUnlocked(tracks, track.id, completedSessionIds);
                const finished = isTrackCompleted(track, completedSessionIds);
                const lockReason = getTrackLockReason(tracks, track.id, completedSessionIds);
                const doneCount = track.sessions.filter((s) =>
                  completedSessionIds.includes(s.id)
                ).length;
                const isExpanded = expandedTrackId === track.id;
                const panelId = `site-track-panel-${track.id}`;

                return (
                  <div
                    key={track.id}
                    className={`overflow-hidden rounded-2xl border bg-card transition-colors ${
                      unlocked ? 'border-border-warm' : 'border-border-warm/70 bg-card/70'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setExpandedTrackId(isExpanded ? null : track.id);
                        setPeekDayId(null);
                      }}
                      aria-expanded={isExpanded}
                      aria-controls={panelId}
                      className="flex min-h-[88px] w-full items-start justify-between gap-4 p-5 text-left transition-colors hover:bg-surface/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sage"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase ${
                              unlocked ? 'text-sage' : 'text-stone-muted'
                            }`}
                          >
                            {!unlocked && <LockIcon />}
                            {finished && <CheckIcon />}
                            Track {track.order}
                            {track.eveningSuggested ? ' · Evening' : ''}
                          </span>
                          <span className="text-xs text-stone-muted">
                            {track.sessions.length} days · {track.defaultDurationMin} min
                          </span>
                          {unlocked && doneCount > 0 && !finished && (
                            <span className="text-xs font-medium text-sage">
                              {doneCount} of {track.sessions.length} done
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1.5 font-serif text-xl font-normal text-charcoal">
                          {track.title}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-stone-muted">
                          {track.tagline}
                        </p>
                      </div>
                      <span className="flex shrink-0 items-center gap-1 pt-1 text-xs font-medium text-stone-muted">
                        {isExpanded ? 'Hide days' : 'View days'}
                        <svg
                          className={`h-5 w-5 transition-transform duration-200 ${
                            isExpanded ? 'rotate-180' : ''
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
                      </span>
                    </button>

                    {isExpanded && (
                      <div
                        id={panelId}
                        className="border-t border-border-warm/70 bg-paper/55 px-5 pt-4 pb-5"
                      >
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                          <p className="text-xs text-stone-muted">
                            {unlocked
                              ? 'Days open one at a time.'
                              : `${lockReason}. Prayed it before? Tap any day to open it.`}
                          </p>
                          {unlocked && (
                            <button
                              type="button"
                              onClick={() => onOpenTrack(track)}
                              className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-sage px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sage-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
                            >
                              {doneCount > 0 && !finished
                                ? `Continue ${track.shortTitle}`
                                : finished
                                  ? `Revisit ${track.shortTitle}`
                                  : `Begin ${track.shortTitle}`}
                            </button>
                          )}
                        </div>

                        <ol className="grid gap-2.5 sm:grid-cols-2">
                          {track.sessions.map((session) => {
                            const sessionUnlocked = isSessionUnlocked(
                              tracks,
                              session,
                              completedSessionIds
                            );
                            const sessionDone = completedSessionIds.includes(session.id);
                            const reason = getSessionLockReason(
                              tracks,
                              session,
                              completedSessionIds
                            );

                            if (!sessionUnlocked) {
                              const peeking = peekDayId === session.id;
                              const peekId = `site-day-peek-${session.id}`;
                              return (
                                <li key={session.id}>
                                  <button
                                    type="button"
                                    onClick={() => setPeekDayId(peeking ? null : session.id)}
                                    aria-expanded={peeking}
                                    aria-controls={peekId}
                                    className="flex min-h-[76px] w-full flex-col justify-between rounded-xl border border-border-warm/60 bg-surface/45 p-3.5 text-left transition-colors hover:bg-surface/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
                                  >
                                    <div className="flex w-full items-center justify-between gap-2 opacity-75">
                                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-muted">
                                        <LockIcon className="h-3.5 w-3.5" />
                                        Day {session.dayNumber}
                                        <span className="sr-only"> (not open yet)</span>
                                      </span>
                                      <span className="text-xs text-stone-muted">
                                        {session.scripture.reference}
                                      </span>
                                    </div>
                                    <span className="mt-1 font-serif text-base text-charcoal/75">
                                      {session.title}
                                    </span>
                                  </button>
                                  {peeking && (
                                    <div
                                      id={peekId}
                                      className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 rounded-xl bg-surface/70 pl-3 pr-1"
                                    >
                                      <span className="py-2 text-xs text-stone-muted">{reason}.</span>
                                      <button
                                        type="button"
                                        onClick={() => onStartSession(session)}
                                        className="inline-flex min-h-[48px] items-center rounded-lg px-2 text-xs font-medium text-sage underline decoration-sage/40 underline-offset-4 transition-colors hover:text-sage-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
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
                                  className="flex min-h-[76px] w-full flex-col justify-between rounded-xl border border-border-warm bg-card p-3.5 text-left transition-colors hover:border-sage/50 hover:bg-surface/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
                                >
                                  <div className="flex w-full items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase text-sage">
                                      {sessionDone && <CheckIcon />}
                                      Day {session.dayNumber}
                                    </span>
                                    <span className="text-xs font-medium text-stone-muted">
                                      {session.scripture.reference}
                                    </span>
                                  </div>
                                  <span className="mt-1 font-serif text-base text-charcoal">
                                    {session.title}
                                  </span>
                                  <span className="mt-0.5 text-xs leading-relaxed text-stone-muted">
                                    {session.focus}
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ol>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* 3 Right Now Resets */}
            <div className="mt-12">
              <p className="text-xs font-semibold tracking-widest uppercase text-stone-muted">
                Right Now · 3-minute immediate resets (always open)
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

        {/* Scripture for Every Moment: 19 themes & 135 BSB verses in four groups */}
        <section
          id="themes"
          className="border-t border-border-warm/80 bg-card/55 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-4xl px-6">
            <p className="text-xs font-semibold tracking-widest uppercase text-sage">
              Scripture for every moment · always open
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
                  <ul
                    aria-labelledby={`site-moment-group-${group.id}`}
                    className="mt-2 divide-y divide-border-warm/70"
                  >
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
                Begin Day 1 or pray Today&rsquo;s verse right in your browser—complete with a
                spoken guide, ambient hymn pad, selectable breathing rhythms, and private closing
                prayer.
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
