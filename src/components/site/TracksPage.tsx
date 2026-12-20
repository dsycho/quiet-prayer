import {
  getNextSession,
  getSessionLockReason,
  getTrackLockReason,
  isSessionUnlocked,
  isTrackCompleted,
  isTrackUnlocked,
} from '../../lib/progression';
import type { PrayerProgress, PrayerSession, PrayerTrack } from '../../types/prayer';
import { CheckIcon, Chevron, LockIcon, PageIntro, focusRing } from './siteUi';

/** Which tracks and days are open. App keeps it, so Back returns to the page as it was left. */
export interface TracksUi {
  openTrackId: string | null;
  peekDayId: string | null;
}

export const INITIAL_TRACKS_UI: TracksUi = {
  openTrackId: null,
  peekDayId: null,
};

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

interface TracksPageProps {
  ui: TracksUi;
  onChangeUi: (update: (prev: TracksUi) => TracksUi) => void;
  tracks: PrayerTrack[];
  progress: PrayerProgress;
  onStartSession: (session: PrayerSession) => void;
  onOpenTrack: (track: PrayerTrack) => void;
}

/** Tracks: Foundations first, then any path. */
export function TracksPage({
  ui,
  onChangeUi,
  tracks,
  progress,
  onStartSession,
  onOpenTrack,
}: TracksPageProps) {
  const { openTrackId, peekDayId } = ui;
  const { completedSessionIds, reflections } = progress;
  const isDone = (id: string) => completedSessionIds.includes(id);
  const isEvening = typeof window !== 'undefined' && new Date().getHours() >= 18;

  const setPeekDayId = (id: string | null) => onChangeUi((prev) => ({ ...prev, peekDayId: id }));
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
    <div className="mx-auto max-w-4xl px-6 pt-10 pb-16 sm:pt-14 sm:pb-20">
      <PageIntro eyebrow="Tracks" title="Learn to pray, one day at a time">
        Short guided paths that each teach one way to pray. Begin with Foundations; after that,
        choose any path.
      </PageIntro>

      <div className="mt-8 grid gap-6 md:grid-cols-2 md:items-start">
        {foundations &&
          (() => {
            const next = getNextSession(foundations, completedSessionIds);
            const doneCount = foundations.sessions.filter((s) => isDone(s.id)).length;
            const started = doneCount > 0 && !foundationsDone;
            const open = openTrackId === foundations.id;
            const panelId = `site-track-panel-${foundations.id}`;
            return (
              <div className="rounded-2xl border border-border-warm bg-card p-5">
                <p className="flex items-center gap-1 text-xs text-stone-muted">
                  {foundationsDone && <CheckIcon className="h-3.5 w-3.5 text-sage" />}
                  {foundationsDone
                    ? 'Walked through'
                    : started
                      ? `${doneCount} of ${foundations.sessions.length} days prayed`
                      : 'Start here'}
                  {' · '}
                  {foundations.sessions.length} days · {foundations.defaultDurationMin} min
                </p>
                <h2 className="mt-1.5 font-serif text-2xl font-normal text-charcoal">
                  {foundations.title}
                </h2>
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
          <h2 className="text-sm font-normal text-stone-muted">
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
          </h2>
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
                          {getTrackLockReason(tracks, track.id, completedSessionIds)}. Prayed it
                          before? Tap any day to open it.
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
  );
}
