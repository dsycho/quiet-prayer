import type { DailyDay } from '../../lib/dailyVerse';
import { MOMENT_THEMES } from '../../lib/moments';
import { getNextSession, isTrackCompleted, isTrackUnlocked } from '../../lib/progression';
import type {
  DailyMode,
  DurationMinutes,
  PrayerProgress,
  PrayerSession,
  PrayerTrack,
} from '../../types/prayer';
import { DailyVerseCard } from '../DailyVerseCard';
import {
  ArrowIcon,
  CheckIcon,
  Eyebrow,
  focusRing,
  pageHref,
  pageLinkClick,
  type SitePage,
} from './siteUi';

interface HomePageProps {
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
  onNavigate: (page: SitePage) => void;
}

const DURATION_WORDS = { 3: 'Three', 5: 'Five', 10: 'Ten' } as const;

const linkClass = `inline-flex min-h-[48px] items-center gap-1.5 rounded-lg px-1 text-sm font-medium text-sage transition-colors hover:text-sage-dark ${focusRing}`;

/** Today: the day's verse up front, then a short way into your track and into Moments. */
export function HomePage({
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
  onNavigate,
}: HomePageProps) {
  const { completedSessionIds } = progress;
  const isDone = (id: string) => completedSessionIds.includes(id);

  // The track you were last praying, if it is open to you; otherwise Foundations.
  const track =
    tracks.find(
      (t) => t.id === progress.activeTrackId && isTrackUnlocked(tracks, t.id, completedSessionIds)
    ) ?? tracks[0];
  const trackDone = track ? isTrackCompleted(track, completedSessionIds) : false;
  const trackDoneCount = track ? track.sessions.filter((s) => isDone(s.id)).length : 0;
  const trackNext = track ? getNextSession(track, completedSessionIds) : undefined;

  return (
    <>
      {/* Today's verse, right up front */}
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
          <p className="mt-2 text-sm leading-relaxed text-stone-muted">{dailyDay.season.line}</p>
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

      {/* A short way into the other pages */}
      <section aria-label="Keep going" className="border-t border-border-warm/80 bg-card/55">
        <div className="mx-auto grid max-w-4xl gap-4 px-6 py-12 sm:gap-6 sm:py-16 md:grid-cols-2">
          {track && trackNext && (
            <div className="flex flex-col rounded-2xl border border-border-warm bg-card p-5">
              <Eyebrow>Tracks</Eyebrow>
              <p className="mt-3 flex items-center gap-1 text-xs text-stone-muted">
                {trackDone && <CheckIcon className="h-3.5 w-3.5 text-sage" />}
                {trackDone
                  ? 'Walked through'
                  : trackDoneCount > 0
                    ? `${trackDoneCount} of ${track.sessions.length} days prayed`
                    : 'Start here'}
                {' · '}
                {track.sessions.length} days · {track.defaultDurationMin} min
              </p>
              <h2 className="mt-1 font-serif text-2xl font-normal text-charcoal">{track.title}</h2>
              <p className="mt-1 text-sm text-stone-muted">
                {trackDone
                  ? 'Choose your next path whenever you’re ready.'
                  : `Day ${trackNext.dayNumber} · ${trackNext.title} · ${trackNext.scripture.reference}`}
              </p>
              <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-4">
                {trackDone ? (
                  <a
                    href={pageHref('tracks')}
                    onClick={pageLinkClick('tracks', onNavigate)}
                    className={`flex min-h-[48px] items-center justify-center rounded-xl border border-sage/50 bg-sage-soft px-4 text-sm font-medium text-sage-dark transition-colors hover:bg-sage-soft/70 ${focusRing}`}
                  >
                    Choose a next path
                  </a>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpenTrack(track)}
                      className={`flex min-h-[48px] items-center justify-center rounded-xl border border-sage/50 bg-sage-soft px-4 text-sm font-medium text-sage-dark transition-colors hover:bg-sage-soft/70 ${focusRing}`}
                    >
                      {trackDoneCount > 0 ? `Continue · Day ${trackNext.dayNumber}` : 'Begin Day 1'}
                    </button>
                    <a
                      href={pageHref('tracks')}
                      onClick={pageLinkClick('tracks', onNavigate)}
                      className={linkClass}
                    >
                      All tracks
                      <ArrowIcon />
                    </a>
                  </>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-col rounded-2xl border border-border-warm bg-card p-5">
            <Eyebrow>Moments</Eyebrow>
            <h2 className="mt-3 font-serif text-2xl font-normal text-charcoal">
              Pray what you&rsquo;re carrying
            </h2>
            <p className="mt-1 text-sm text-stone-muted">
              {MOMENT_THEMES.length} moments of life, from grief to gratitude. Or take a 3-minute
              reset:
            </p>
            <ul aria-label="3-minute resets" className="mt-3 flex flex-wrap gap-2">
              {rightNow.map((session) => (
                <li key={session.id}>
                  <button
                    type="button"
                    onClick={() => onStartSession(session)}
                    className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-border-warm bg-paper px-4 text-sm text-charcoal transition-colors hover:border-sage/50 hover:bg-surface/70 ${focusRing}`}
                  >
                    <span>{session.title}</span>
                    <span className="text-xs text-stone-muted">· 3 min</span>
                    {isDone(session.id) && <CheckIcon className="h-3.5 w-3.5 shrink-0 text-sage" />}
                  </button>
                </li>
              ))}
            </ul>
            {resetSound && (
              <p className="mt-2 text-xs text-stone-muted">They start right away, {resetSound}.</p>
            )}
            <div className="mt-auto pt-3">
              <a
                href={pageHref('moments')}
                onClick={pageLinkClick('moments', onNavigate)}
                className={linkClass}
              >
                All moments
                <ArrowIcon />
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
