import { useState, type ReactNode } from 'react';
import type { DailyDay } from '../lib/dailyVerse';
import { MOMENT_GROUPS, MOMENT_THEMES, MOMENT_VERSE_COUNT, countPrayedVerses } from '../lib/moments';
import {
  getNextSession,
  getSessionLockReason,
  getTrackLockReason,
  isSessionUnlocked,
  isTrackCompleted,
  isTrackUnlocked,
} from '../lib/progression';
import type {
  DailyMode,
  DurationMinutes,
  PrayerProgress,
  PrayerSession,
  PrayerTrack,
} from '../types/prayer';
import { DailyVerseCard } from './DailyVerseCard';

/** Which parts of Home are open. App keeps it, so Back returns to the page as it was left. */
export interface WebsiteHomeUi {
  openTrackId: string | null;
  peekDayId: string | null;
}

export const INITIAL_WEBSITE_HOME_UI: WebsiteHomeUi = {
  openTrackId: null,
  peekDayId: null,
};

interface WebsiteHomeProps {
  ui: WebsiteHomeUi;
  onChangeUi: (update: (prev: WebsiteHomeUi) => WebsiteHomeUi) => void;
  tracks: PrayerTrack[];
  rightNow: PrayerSession[];
  progress: PrayerProgress;
  dailyDay: DailyDay;
  dailyMode: DailyMode;
  durationMin: DurationMinutes;
  prayedDailyToday: boolean;
  /** How the 3-minute resets sound when they start, e.g. "with soft music and a gentle voice"; null if silent. */
  resetSound: string | null;
  onChangeDailyMode: (mode: DailyMode) => void;
  onBeginDaily: () => void;
  onKeepDaily: () => void;
  onReleaseDaily: () => void;
  onStartSession: (session: PrayerSession) => void;
  onOpenTrack: (track: PrayerTrack) => void;
  onOpenMoment: (themeId: string) => void;
  onClearData: () => void;
}

const DURATION_WORDS = { 3: 'Three', 5: 'Five', 10: 'Ten' } as const;

/** Natural Psalms movement: Light (Orientation) -> Storm (Disorientation) -> Valley -> Renewal. */
const STAGE_META: Record<
  string,
  { order: number; image: string; description: string }
> = {
  light: {
    order: 0,
    image: './stage-light.jpg',
    description: 'When life feels steady—pausing to receive joy, gratitude, and wonder.',
  },
  storm: {
    order: 1,
    image: './stage-storm.jpg',
    description: 'When life feels heavy or breaks open—honest lament, grief, and 3-minute resets.',
  },
  valley: {
    order: 2,
    image: './stage-valley.jpg',
    description: 'In the slow middle—enduring weariness, waiting quietly, and learning peace.',
  },
  renewal: {
    order: 3,
    image: './stage-renewal.jpg',
    description: 'Emerging on the other side—deeper hope, wisdom, and steady faith.',
  },
};

const ORDERED_MOMENT_GROUPS = [...MOMENT_GROUPS].sort((a, b) => {
  const ia = STAGE_META[a.id]?.order ?? 99;
  const ib = STAGE_META[b.id]?.order ?? 99;
  return ia - ib;
});

const PROMISES = [
  {
    title: 'Scripture, never empty silence',
    body: 'Every session rests on Scripture from the Berean Standard Bible, quoted word for word, with a spoken guide and a soft hymn pad.',
  },
  {
    title: 'Gentle on anxious minds',
    body: 'Gentle breathing with no holds unless you choose them, an eyes-open option, a Ground button whenever you pray, and prayers offered once, never repeated to feel sure.',
  },
  {
    title: 'Grace, not streaks',
    body: 'No streaks or scores. Miss a week and pick up where you left off. Your progress and notes stay on this device.',
  },
];

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage';

const LockIcon = ({ className = 'h-3.5 w-3.5' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <path
      fillRule="evenodd"
      d="M10 2a4 4 0 0 0-4 4v2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1V6a4 4 0 0 0-4-4Zm2.5 6V6a2.5 2.5 0 0 0-5 0v2h5Z"
      clipRule="evenodd"
    />
  </svg>
);

const CheckIcon = ({ className = 'h-3.5 w-3.5' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <path
      fillRule="evenodd"
      d="M16.704 5.29a1 1 0 0 1 .006 1.414l-7.2 7.25a1 1 0 0 1-1.42 0l-3.3-3.32a1 1 0 1 1 1.42-1.41l2.59 2.606 6.49-6.535a1 1 0 0 1 1.414-.005Z"
      clipRule="evenodd"
    />
  </svg>
);

const Chevron = ({ open }: { open: boolean }) => (
  <svg
    className={`h-5 w-5 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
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
);

const Eyebrow = ({ children }: { children: ReactNode }) => (
  <p className="text-xs font-semibold tracking-widest uppercase text-sage">{children}</p>
);

interface DayListProps {
  track: PrayerTrack;
  tracks: PrayerTrack[];
  completedSessionIds: string[];
  reflections: PrayerProgress['reflections'];
  peekDayId: string | null;
  onPeek: (sessionId: string | null) => void;
  onStartSession: (session: PrayerSession) => void;
}

/** A track's days: open days start a session; tapping a locked day offers "Pray it now". */
function DayList({
  track,
  tracks,
  completedSessionIds,
  reflections,
  peekDayId,
  onPeek,
  onStartSession,
}: DayListProps) {
  const next = getNextSession(track, completedSessionIds);
  const finished = isTrackCompleted(track, completedSessionIds);

  return (
    <ol className="space-y-0.5" aria-label={`${track.title} days`}>
      {track.sessions.map((session) => {
        const done = completedSessionIds.includes(session.id);
        const unlocked = isSessionUnlocked(tracks, session, completedSessionIds);

        if (!unlocked) {
          const peeking = peekDayId === session.id;
          const peekId = `site-day-peek-${session.id}`;
          return (
            <li key={session.id}>
              <button
                type="button"
                onClick={() => onPeek(peeking ? null : session.id)}
                aria-expanded={peeking}
                aria-controls={peeking ? peekId : undefined}
                className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-surface ${focusRing}`}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border-warm bg-surface text-stone-muted">
                  <LockIcon />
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
                  className="mb-1 ml-12 flex flex-wrap items-center justify-between gap-x-3 rounded-xl bg-surface/70 pr-1 pl-3"
                >
                  <span className="py-2 text-xs text-stone-muted">
                    {getSessionLockReason(tracks, session, completedSessionIds)}.
                  </span>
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

        const isNext = !finished && session.id === next.id;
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
                {done ? <CheckIcon className="h-4 w-4" /> : session.dayNumber}
                {done && <span className="sr-only">Prayed: </span>}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-charcoal">
                  Day {session.dayNumber}: {session.title}
                </span>
                <span className="block text-xs text-stone-muted">
                  {session.scripture.reference}
                  {reflections[session.id]?.note ? ' · Note saved' : ''}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export function WebsiteHome({
  ui,
  onChangeUi,
  tracks,
  rightNow,
  progress,
  dailyDay,
  dailyMode,
  durationMin,
  prayedDailyToday,
  resetSound,
  onChangeDailyMode,
  onBeginDaily,
  onKeepDaily,
  onReleaseDaily,
  onStartSession,
  onOpenTrack,
  onOpenMoment,
  onClearData,
}: WebsiteHomeProps) {
  const { openTrackId, peekDayId } = ui;
  const [showDataOptions, setShowDataOptions] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const setPeekDayId = (id: string | null) => onChangeUi((prev) => ({ ...prev, peekDayId: id }));

  const { completedSessionIds, reflections, pausedDates, heldDailyVerse } = progress;
  const isDone = (id: string) => completedSessionIds.includes(id);
  const isEvening = typeof window !== 'undefined' && new Date().getHours() >= 18;
  const daysInStillness = pausedDates.length;
  const hasLocalData =
    daysInStillness > 0 ||
    completedSessionIds.length > 0 ||
    Object.keys(reflections).length > 0 ||
    heldDailyVerse !== null;

  const toggleTrack = (trackId: string) => {
    onChangeUi((prev) => ({
      ...prev,
      openTrackId: prev.openTrackId === trackId ? null : trackId,
      peekDayId: null,
    }));
  };

  const [foundations, ...otherTracks] = tracks;
  const foundationsDone = foundations ? isTrackCompleted(foundations, completedSessionIds) : false;

  return (
    <div className="min-h-dvh bg-paper text-charcoal">
      <header className="sticky top-0 z-30 border-b border-border-warm/80 bg-paper/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <a
            href="#top"
            className={`inline-flex min-h-[48px] shrink-0 items-center rounded-lg font-serif text-lg tracking-tight text-charcoal ${focusRing}`}
          >
            Quiet Prayer
          </a>
          <nav aria-label="Sections" className="flex items-center gap-0.5 sm:gap-1">
            <a
              href="#top"
              className={`hidden min-h-[48px] min-w-[48px] items-center justify-center rounded-xl px-3 text-sm font-medium text-stone-muted transition-colors hover:bg-surface/60 hover:text-charcoal sm:inline-flex ${focusRing}`}
            >
              Today
            </a>
            <a
              href="#tracks"
              className={`inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl px-2.5 text-sm font-medium text-stone-muted transition-colors hover:bg-surface/60 hover:text-charcoal sm:px-3 ${focusRing}`}
            >
              Tracks
            </a>
            <a
              href="#themes"
              className={`inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl px-2.5 text-sm font-medium text-stone-muted transition-colors hover:bg-surface/60 hover:text-charcoal sm:px-3 ${focusRing}`}
            >
              Moments
            </a>
            <a
              href="#approach"
              className={`hidden min-h-[48px] min-w-[48px] items-center justify-center rounded-xl px-3 text-sm font-medium text-stone-muted transition-colors hover:bg-surface/60 hover:text-charcoal sm:inline-flex ${focusRing}`}
            >
              About
            </a>
          </nav>
        </div>
      </header>

      <main id="top">
        {/* Hero: Today's verse, right up front */}
        <section className="mx-auto grid max-w-4xl gap-6 px-6 pt-8 pb-14 sm:gap-8 sm:pt-16 md:grid-cols-[1fr_1.15fr] md:grid-rows-[auto_1fr] md:items-start md:gap-x-12 md:gap-y-7 md:pb-20">
          <div className="md:col-start-1 md:row-start-1 md:pt-4">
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
            <h1 className="mt-3 font-serif text-[2.4rem] leading-[1.1] font-normal tracking-tight text-charcoal sm:mt-4 sm:text-5xl">
              {DURATION_WORDS[durationMin]} quiet minutes with God
            </h1>
            <p className="mt-3 text-lg leading-relaxed text-stone-muted sm:mt-4">
              One verse, prayed slowly. No accounts, no streaks.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-stone-muted">
              {dailyDay.season.line}
            </p>
          </div>

          <DailyVerseCard
            day={dailyDay}
            mode={dailyMode}
            durationMin={durationMin}
            prayedToday={prayedDailyToday}
            className="md:col-start-2 md:row-start-1 md:row-span-2"
            onChangeMode={onChangeDailyMode}
            onBegin={onBeginDaily}
            onKeep={onKeepDaily}
            onRelease={onReleaseDaily}
          />

          <figure className="overflow-hidden rounded-2xl border border-border-warm/80 bg-card shadow-[0_1px_3px_rgba(35,34,32,0.04)] md:col-start-1 md:row-start-2">
            <img
              src="./hero-stillness.jpg"
              alt=""
              width={1200}
              height={675}
              decoding="async"
              className="block aspect-[16/9] w-full object-cover"
            />
          </figure>
        </section>

        {/* Tracks: Foundations first, then any path */}
        <section id="tracks" className="border-t border-border-warm/80 py-14 sm:py-20">
          <div className="mx-auto max-w-4xl px-6">
            <Eyebrow>Tracks</Eyebrow>
            <h2 className="mt-3 font-serif text-3xl leading-snug font-normal text-charcoal">
              Learn to pray, one day at a time
            </h2>
            <p className="mt-2 max-w-xl text-base leading-relaxed text-stone-muted">
              Short guided paths that each teach one way to pray. Begin with Foundations; after
              that, choose any path.
            </p>

            <div className="mt-8 grid gap-6 md:grid-cols-2 md:items-start">
              {foundations && (() => {
                const next = getNextSession(foundations, completedSessionIds);
                const doneCount = foundations.sessions.filter((s) => isDone(s.id)).length;
                const started = doneCount > 0 && !foundationsDone;
                const open = openTrackId === foundations.id;
                const panelId = `site-track-panel-${foundations.id}`;
                return (
                  <div className="rounded-2xl border border-border-warm bg-card p-5">
                    <p className="flex items-center gap-1 text-xs text-stone-muted">
                      {foundationsDone && <CheckIcon className="h-3.5 w-3.5 text-sage" />}
                      {foundationsDone ? 'Walked through' : started ? `${doneCount} of ${foundations.sessions.length} days prayed` : 'Start here'}
                      {' · '}
                      {foundations.sessions.length} days · {foundations.defaultDurationMin} min
                    </p>
                    <h3 className="mt-1.5 font-serif text-2xl font-normal text-charcoal">
                      {foundations.title}
                    </h3>
                    <p className="mt-1 text-sm text-stone-muted">
                      {foundationsDone ? 'Day 1' : `Day ${next.dayNumber}`} · {next.title} ·{' '}
                      {next.scripture.reference}
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenTrack(foundations)}
                      className={`mt-4 flex min-h-[52px] w-full items-center justify-center rounded-xl bg-sage px-5 py-3 text-base font-medium text-white transition-colors hover:bg-sage-dark ${focusRing}`}
                    >
                      {started
                        ? `Continue · Day ${next.dayNumber}`
                        : foundationsDone
                          ? 'Begin again'
                          : 'Begin Day 1'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleTrack(foundations.id)}
                      aria-expanded={open}
                      aria-controls={open ? panelId : undefined}
                      className={`mt-2 inline-flex min-h-[48px] items-center gap-1 rounded-lg px-1 text-sm font-medium text-stone-muted transition-colors hover:text-charcoal ${focusRing}`}
                    >
                      {open ? 'Hide the days' : `See all ${foundations.sessions.length} days`}
                      <Chevron open={open} />
                    </button>
                    {open && (
                      <div id={panelId} className="mt-1">
                        <DayList
                          track={foundations}
                          tracks={tracks}
                          completedSessionIds={completedSessionIds}
                          reflections={reflections}
                          peekDayId={peekDayId}
                          onPeek={setPeekDayId}
                          onStartSession={onStartSession}
                        />
                      </div>
                    )}
                  </div>
                );
              })()}

              <div>
                <p className="text-sm text-stone-muted">
                  Then choose any path
                  {!foundationsDone && (
                    <>
                      {' · '}
                      <span className="inline-flex items-center gap-1 align-middle">
                        <LockIcon className="h-3 w-3" />
                        opens after Foundations
                      </span>
                    </>
                  )}
                </p>
                <ul className="mt-2 divide-y divide-border-warm/80 border-y border-border-warm/80">
                  {otherTracks.map((track) => {
                    const unlocked = isTrackUnlocked(tracks, track.id, completedSessionIds);
                    const finished = isTrackCompleted(track, completedSessionIds);
                    const doneCount = track.sessions.filter((s) => isDone(s.id)).length;
                    const next = getNextSession(track, completedSessionIds);
                    const open = openTrackId === track.id;
                    const panelId = `site-track-panel-${track.id}`;
                    return (
                      <li key={track.id}>
                        <button
                          type="button"
                          onClick={() => toggleTrack(track.id)}
                          aria-expanded={open}
                          aria-controls={open ? panelId : undefined}
                          className={`flex min-h-[64px] w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-surface/50 ${focusRing} focus-visible:-outline-offset-2`}
                        >
                          <span className="min-w-0">
                            <span className="flex flex-wrap items-center gap-x-2 text-base font-medium text-charcoal">
                              {track.title}
                              {track.eveningSuggested && (
                                <span className="text-xs font-normal text-stone-muted">
                                  · {isEvening ? 'tonight' : 'evenings'}
                                </span>
                              )}
                            </span>
                            <span className="mt-0.5 block text-xs leading-snug text-stone-muted">
                              {track.tagline}
                            </span>
                          </span>
                          <span className="flex shrink-0 items-center gap-1 text-xs text-stone-muted">
                            {!unlocked && <LockIcon />}
                            {finished && <CheckIcon className="h-3.5 w-3.5 text-sage" />}
                            {unlocked && doneCount > 0 && !finished
                              ? `${doneCount} of ${track.sessions.length}`
                              : `${track.sessions.length} days`}
                            <Chevron open={open} />
                          </span>
                        </button>
                        {open && (
                          <div id={panelId} className="pb-4">
                            {unlocked ? (
                              <button
                                type="button"
                                onClick={() => onOpenTrack(track)}
                                className={`mb-2 flex min-h-[48px] w-full items-center justify-center rounded-xl border border-sage/50 bg-sage-soft px-4 text-sm font-medium text-sage-dark transition-colors hover:bg-sage-soft/70 ${focusRing}`}
                              >
                                {doneCount > 0 && !finished
                                  ? `Continue · Day ${next.dayNumber}`
                                  : finished
                                    ? 'Begin again'
                                    : 'Begin Day 1'}
                              </button>
                            ) : (
                              <p className="mb-2 rounded-xl bg-surface/60 px-3.5 py-2.5 text-xs leading-relaxed text-stone-muted">
                                {getTrackLockReason(tracks, track.id, completedSessionIds)}.
                                Prayed it before? Tap any day to open it.
                              </p>
                            )}
                            <DayList
                              track={track}
                              tracks={tracks}
                              completedSessionIds={completedSessionIds}
                              reflections={reflections}
                              peekDayId={peekDayId}
                              onPeek={setPeekDayId}
                              onStartSession={onStartSession}
                            />
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Scripture for every moment: four stages of prayer with 3-min resets folded into Storm & shadow */}
        <section id="themes" className="border-t border-border-warm/80 bg-card/55 py-14 sm:py-20">
          <div className="mx-auto max-w-4xl px-6">
            <Eyebrow>Scripture for every moment</Eyebrow>
            <h2 className="mt-3 font-serif text-3xl leading-snug font-normal text-charcoal">
              Pray what you&rsquo;re carrying
            </h2>
            <p className="mt-2 max-w-xl text-base leading-relaxed text-stone-muted">
              Four stages of honest prayer across {MOMENT_THEMES.length} moments of life, with{' '}
              {MOMENT_VERSE_COUNT} Berean Standard Bible verses to pray slowly.
            </p>

            <div className="mt-8 grid gap-6 md:grid-cols-2">
              {ORDERED_MOMENT_GROUPS.map((group) => {
                const meta = STAGE_META[group.id];
                const isStorm = group.id === 'storm';
                return (
                  <article
                    key={group.id}
                    aria-labelledby={`home-moment-group-${group.id}`}
                    className="flex flex-col overflow-hidden rounded-2xl border border-border-warm bg-card shadow-[0_1px_2px_rgba(35,34,32,0.03)]"
                  >
                    {meta?.image && (
                      <img
                        src={meta.image}
                        alt=""
                        width={960}
                        height={540}
                        loading="lazy"
                        decoding="async"
                        className="block h-32 w-full object-cover sm:h-36"
                      />
                    )}
                    <div className="flex flex-1 flex-col p-5">
                      <h3
                        id={`home-moment-group-${group.id}`}
                        className="font-serif text-xl font-normal text-charcoal"
                      >
                        {group.title}
                      </h3>
                      {meta?.description && (
                        <p className="mt-1 text-sm leading-relaxed text-stone-muted">
                          {meta.description}
                        </p>
                      )}
                      {isStorm && resetSound && (
                        <p className="mt-1 text-xs text-stone-muted">
                          3-minute resets start right away, {resetSound}.
                        </p>
                      )}
                      <ul
                        aria-labelledby={`home-moment-group-${group.id}`}
                        className="mt-4 flex flex-wrap gap-2"
                      >
                        {isStorm &&
                          rightNow.map((session) => (
                            <li key={session.id}>
                              <button
                                type="button"
                                onClick={() => onStartSession(session)}
                                className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-border-warm bg-paper px-4 text-sm text-charcoal transition-colors hover:border-sage/50 hover:bg-surface/70 ${focusRing}`}
                              >
                                <span>{session.title}</span>
                                <span className="text-xs text-stone-muted">· 3 min</span>
                                {isDone(session.id) && (
                                  <CheckIcon className="h-3.5 w-3.5 shrink-0 text-sage" />
                                )}
                              </button>
                            </li>
                          ))}
                        {group.themes.map((theme) => {
                          const prayedBefore = countPrayedVerses(theme, completedSessionIds) > 0;
                          return (
                            <li key={theme.id}>
                              <button
                                type="button"
                                onClick={() => onOpenMoment(theme.id)}
                                className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-border-warm bg-paper px-4 text-sm text-charcoal transition-colors hover:border-sage/50 hover:bg-surface/70 ${focusRing}`}
                              >
                                <span>{theme.title}</span>
                                {prayedBefore && (
                                  <CheckIcon className="h-3.5 w-3.5 shrink-0 text-sage" />
                                )}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* What makes it different */}
        <section id="approach" className="border-t border-border-warm/80 py-14 sm:py-20">
          <div className="mx-auto max-w-4xl px-6">
            <Eyebrow>Approach</Eyebrow>
            <h2 className="mt-3 font-serif text-3xl leading-snug font-normal text-charcoal">
              Made for real nervous systems and honest faith
            </h2>
            <ul className="mt-8 grid gap-6 sm:grid-cols-3">
              {PROMISES.map((item) => (
                <li key={item.title} className="border-t-2 border-sage/40 pt-4">
                  <h3 className="font-serif text-lg font-normal text-charcoal">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-stone-muted">{item.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-border-warm/80 py-8">
        <div className="mx-auto max-w-4xl space-y-4 px-6 text-xs leading-relaxed text-stone-muted">
          {hasLocalData && (
            <div className="border-b border-border-warm/70 pb-4">
              <button
                type="button"
                onClick={() => {
                  setShowDataOptions((prev) => !prev);
                  setConfirmClear(false);
                }}
                aria-expanded={showDataOptions}
                className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl px-1 text-xs font-medium text-charcoal transition-colors hover:text-sage ${focusRing}`}
              >
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-sage" aria-hidden="true" />
                {daysInStillness > 0
                  ? daysInStillness === 1
                    ? '1 day in stillness · Your data on this device'
                    : `${daysInStillness} days in stillness · Your data on this device`
                  : 'Your saved verse & notes on this device'}
              </button>

              {showDataOptions && (
                <div className="mt-2 max-w-md rounded-2xl border border-border-warm/80 bg-card/85 px-4 py-3.5">
                  <p className="text-xs leading-relaxed text-stone-muted">
                    Your progress and private prayer notes stay only on this device. Sabbath and
                    rest days belong in a faithful rhythm.
                  </p>
                  <div className="mt-2.5 border-t border-border-warm/70 pt-2.5">
                    {!confirmClear ? (
                      <button
                        type="button"
                        onClick={() => setConfirmClear(true)}
                        className={`inline-flex min-h-[48px] items-center rounded-xl px-1 text-xs font-medium text-charcoal underline decoration-border-warm underline-offset-4 transition-colors hover:text-sage ${focusRing}`}
                      >
                        Clear saved progress &amp; prayers on this device
                      </button>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs text-charcoal">Clear all local notes &amp; progress?</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmClear(false)}
                            className={`min-h-[48px] rounded-xl px-3 text-xs font-medium text-stone-muted hover:bg-surface ${focusRing}`}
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
                            className={`min-h-[48px] rounded-xl bg-charcoal px-3 text-xs font-medium text-white hover:opacity-90 ${focusRing}`}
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

          <p>
            Quiet Prayer supports everyday Christian prayer. It is not a substitute for medical
            care, ERP for OCD, or trauma therapy.
          </p>
          <p>Berean Standard Bible (public domain) · No accounts · No analytics · Stays on this device</p>
        </div>
      </footer>
    </div>
  );
}
