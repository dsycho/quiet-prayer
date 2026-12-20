import { MOMENT_GROUPS, MOMENT_THEMES, MOMENT_VERSE_COUNT, countPrayedVerses } from '../../lib/moments';
import type { PrayerSession } from '../../types/prayer';
import { CheckIcon, PageIntro, focusRing } from './siteUi';

/** Natural Psalms movement: Light (Orientation) -> Storm (Disorientation) -> Valley -> Renewal. */
const STAGE_META: Record<string, { order: number; image: string; description: string }> = {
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

interface MomentsPageProps {
  rightNow: PrayerSession[];
  completedSessionIds: string[];
  /** How the 3-minute resets sound when they start, e.g. "with soft music and a gentle voice"; null if silent. */
  resetSound: string | null;
  onStartSession: (session: PrayerSession) => void;
  onOpenMoment: (themeId: string) => void;
}

/** Scripture for every moment: four stages of prayer, with the 3-minute resets in Storm and shadow. */
export function MomentsPage({
  rightNow,
  completedSessionIds,
  resetSound,
  onStartSession,
  onOpenMoment,
}: MomentsPageProps) {
  const isDone = (id: string) => completedSessionIds.includes(id);

  return (
    <div className="mx-auto max-w-4xl px-6 pt-10 pb-16 sm:pt-14 sm:pb-20">
      <PageIntro eyebrow="Scripture for every moment" title="Pray what you’re carrying">
        Four stages of honest prayer across {MOMENT_THEMES.length} moments of life, with{' '}
        {MOMENT_VERSE_COUNT} Berean Standard Bible verses to pray slowly.
      </PageIntro>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {ORDERED_MOMENT_GROUPS.map((group) => {
          const meta = STAGE_META[group.id];
          const isStorm = group.id === 'storm';
          const headingId = `moment-group-${group.id}`;
          return (
            <article
              key={group.id}
              aria-labelledby={headingId}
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
                <h2 id={headingId} className="font-serif text-xl font-normal text-charcoal">
                  {group.title}
                </h2>
                {meta?.description && (
                  <p className="mt-1 text-sm leading-relaxed text-stone-muted">{meta.description}</p>
                )}
                {isStorm && resetSound && (
                  <p className="mt-1 text-xs text-stone-muted">
                    3-minute resets start right away, {resetSound}.
                  </p>
                )}
                <ul aria-labelledby={headingId} className="mt-4 flex flex-wrap gap-2">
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
                          {prayedBefore && <CheckIcon className="h-3.5 w-3.5 shrink-0 text-sage" />}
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
  );
}
