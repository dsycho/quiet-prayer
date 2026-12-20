import { isMomentVersePrayed } from '../lib/moments';
import type { DailyMode, DurationMinutes, MomentTheme, MomentVerse } from '../types/prayer';
import { CrisisLine } from './CrisisLine';
import { PrayModePicker } from './PrayModePicker';

/** Themes for the heaviest moments, where the crisis line sits near the top. */
const CRISIS_LINE_THEMES = new Set(['grief', 'low', 'loneliness']);

interface MomentScreenProps {
  theme: MomentTheme;
  groupTitle: string;
  mode: DailyMode;
  durationMin: DurationMinutes;
  completedSessionIds: string[];
  onChangeMode: (mode: DailyMode) => void;
  onBegin: (verse: MomentVerse) => void;
  backLabel: string;
  onBack: () => void;
}

/** One theme of Scripture for every moment: pick a way to pray, then a verse. */
export function MomentScreen({
  theme,
  groupTitle,
  mode,
  durationMin,
  completedSessionIds,
  onChangeMode,
  onBegin,
  backLabel,
  onBack,
}: MomentScreenProps) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between px-6 pt-8 pb-10">
      <div>
        <header className="flex items-center">
          <button
            type="button"
            onClick={onBack}
            className="-ml-2 inline-flex min-h-[48px] min-w-[48px] items-center gap-1.5 rounded-xl px-2 text-sm font-medium text-charcoal transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
          >
            <svg className="h-5 w-5 text-stone-muted" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M12.78 14.78a.75.75 0 0 1-1.06 0l-4.25-4.25a.75.75 0 0 1 0-1.06l4.25-4.25a.75.75 0 1 1 1.06 1.06L9.06 10l3.72 3.72a.75.75 0 0 1 0 1.06Z"
                clipRule="evenodd"
              />
            </svg>
            {backLabel}
          </button>
        </header>

        <section aria-labelledby="moment-heading" className="mt-5">
          <p className="text-xs font-semibold tracking-widest uppercase text-stone-muted">{groupTitle}</p>
          <h1
            id="moment-heading"
            className="mt-2 font-serif text-[2rem] leading-tight font-normal tracking-tight text-charcoal"
          >
            {theme.title}
          </h1>
          <p className="mt-2 text-base leading-relaxed text-stone-muted">{theme.line}</p>
          {CRISIS_LINE_THEMES.has(theme.id) && (
            <CrisisLine className="mt-4 rounded-xl border border-border-warm/80 bg-surface/50 px-4 pt-3 pb-1" />
          )}
        </section>

        <div className="mt-6">
          <PrayModePicker mode={mode} label="How would you like to pray?" onChange={onChangeMode} />
        </div>

        <section aria-labelledby="moment-verses-heading" className="mt-8">
          <div className="flex items-baseline justify-between gap-2">
            <h2 id="moment-verses-heading" className="font-serif text-xl font-normal text-charcoal">
              Choose a verse
            </h2>
            <span className="text-xs text-stone-muted">{theme.verses.length} verses · BSB</span>
          </div>

          <ul className="mt-4 space-y-3">
            {theme.verses.map((verse) => {
              const prayed = isMomentVersePrayed(theme, verse, completedSessionIds);
              return (
                <li key={verse.reference}>
                  <button
                    type="button"
                    onClick={() => onBegin(verse)}
                    className="group w-full rounded-2xl border border-border-warm bg-card p-5 text-left shadow-[0_1px_2px_rgba(35,34,32,0.03)] transition-colors hover:border-sage/50 hover:bg-surface/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
                  >
                    <span className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase text-sage">
                        {verse.reference}
                        {prayed && (
                          <svg
                            className="h-4 w-4 shrink-0"
                            viewBox="0 0 20 20"
                            fill="currentColor"
                            role="img"
                            aria-label="Prayed before"
                          >
                            <path
                              fillRule="evenodd"
                              d="M16.704 5.29a1 1 0 0 1 .006 1.414l-7.2 7.25a1 1 0 0 1-1.42 0l-3.3-3.32a1 1 0 1 1 1.42-1.41l2.59 2.606 6.49-6.535a1 1 0 0 1 1.414-.005Z"
                              clipRule="evenodd"
                            />
                          </svg>
                        )}
                      </span>
                      <span className="shrink-0 rounded-full bg-sage-soft px-3 py-1 text-xs font-medium text-sage transition-colors group-hover:bg-sage group-hover:text-white">
                        Pray · {durationMin} min
                      </span>
                    </span>
                    <span className="mt-3 block font-serif text-base leading-relaxed text-charcoal">
                      “{verse.text}”
                    </span>
                    {verse.note && (
                      <span className="mt-3 block border-l-2 border-border-warm pl-3 text-xs leading-relaxed text-stone-muted">
                        {verse.note}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <footer className="mt-10 pt-4 text-center text-xs leading-relaxed text-stone-muted">
        There&rsquo;s no wrong verse. Start with the one that meets you today.
      </footer>
    </main>
  );
}
