import { useState } from 'react';
import { DAILY_MODE_OPTIONS, type DailyDay } from '../lib/dailyVerse';
import type { DailyMode, DurationMinutes } from '../types/prayer';

interface DailyVerseCardProps {
  day: DailyDay;
  mode: DailyMode;
  durationMin: DurationMinutes;
  prayedToday: boolean;
  /** Start as a small row that opens into the full card (used while a track is in progress) */
  compact?: boolean;
  onChangeMode: (mode: DailyMode) => void;
  onBegin: () => void;
  onKeep: () => void;
  onRelease: () => void;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function parseDateKey(key: string): Date | null {
  const m = key.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}

/** "since Tuesday" within the last week, otherwise "since Dec 15". */
function sinceLabel(sinceKey: string, todayKey: string): string {
  const since = parseDateKey(sinceKey);
  const today = parseDateKey(todayKey);
  if (!since || !today) return '';
  const days = Math.round((today.getTime() - since.getTime()) / 86_400_000);
  if (days <= 0) return 'since today';
  if (days === 1) return 'since yesterday';
  if (days < 7) return `since ${WEEKDAYS[since.getDay()]}`;
  return `since ${since.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
}

const CheckIcon = () => (
  <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <path
      fillRule="evenodd"
      d="M16.704 5.29a1 1 0 0 1 .006 1.414l-7.2 7.25a1 1 0 0 1-1.42 0l-3.3-3.32a1 1 0 1 1 1.42-1.41l2.59 2.606 6.49-6.535a1 1 0 0 1 1.414-.005Z"
      clipRule="evenodd"
    />
  </svg>
);

export function DailyVerseCard({
  day,
  mode,
  durationMin,
  prayedToday,
  compact = false,
  onChangeMode,
  onBegin,
  onKeep,
  onRelease,
}: DailyVerseCardProps) {
  const [expanded, setExpanded] = useState(!compact);
  const { entry, held } = day;
  const activeMode = DAILY_MODE_OPTIONS.find((m) => m.id === mode) ?? DAILY_MODE_OPTIONS[0];

  if (!expanded) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        aria-expanded={false}
        aria-controls="todays-verse"
        className="mt-4 flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl border border-border-warm bg-surface/65 px-4 py-3 text-left transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
      >
        <div className="min-w-0 flex-1">
          <span
            className="flex items-center gap-1.5 truncate text-xs font-semibold tracking-wider uppercase"
            style={{ color: day.color }}
          >
            <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: day.color }} aria-hidden="true" />
            {held ? 'Your verse' : "Today's verse"} · {day.todaysEntry.title ?? day.season.label}
          </span>
          <span className="mt-0.5 block truncate font-serif text-sm text-charcoal">
            “{entry.text}”
          </span>
        </div>
        <span className="flex shrink-0 items-center gap-1 text-stone-muted">
          {prayedToday && (
            <span className="text-sage" aria-label="Prayed today">
              <CheckIcon />
            </span>
          )}
          <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M5.22 7.72a.75.75 0 0 1 1.06 0L10 11.44l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 8.78a.75.75 0 0 1 0-1.06Z"
              clipRule="evenodd"
            />
          </svg>
        </span>
      </button>
    );
  }

  return (
    <section
      id="todays-verse"
      aria-label="Today's verse"
      className={`${compact ? 'mt-4' : 'mt-8'} rounded-2xl border border-border-warm bg-card p-6 shadow-[0_1px_3px_rgba(35,34,32,0.04)]`}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase"
          style={{ color: day.color }}
        >
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: day.color }} aria-hidden="true" />
          {day.label}
        </span>
        {prayedToday && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-sage">
            <CheckIcon />
            Prayed today
          </span>
        )}
      </div>

      {held && (
        <p className="mt-3 text-xs leading-relaxed text-stone-muted">
          You&rsquo;re staying with this verse {sinceLabel(held.since, day.dateKey)}.
        </p>
      )}

      <blockquote className="mt-4">
        <p className="font-serif text-lg leading-relaxed text-charcoal">“{entry.text}”</p>
        <footer className="mt-2 text-xs font-semibold tracking-wider uppercase text-stone-muted">
          {entry.reference} · BSB
        </footer>
      </blockquote>

      <div className="mt-6">
        <p id="daily-mode-label" className="text-xs font-medium text-stone-muted">
          How would you like to pray it?
        </p>
        <div role="group" aria-labelledby="daily-mode-label" className="mt-2 grid grid-cols-2 gap-2">
          {DAILY_MODE_OPTIONS.map((opt) => {
            const active = opt.id === activeMode.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeMode(opt.id)}
                className={`min-h-[48px] rounded-xl border px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage ${
                  active
                    ? 'border-sage bg-sage-soft text-charcoal'
                    : 'border-border-warm bg-paper text-stone-muted hover:text-charcoal'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs leading-relaxed text-stone-muted" aria-live="polite">
          {activeMode.hint}
        </p>
      </div>

      <button
        type="button"
        onClick={onBegin}
        className="mt-5 flex min-h-[52px] w-full items-center justify-center rounded-xl bg-sage px-5 py-3 text-base font-medium text-white transition-colors hover:bg-sage-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
      >
        Begin · {durationMin} min
      </button>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 text-xs">
        <span className="py-2 text-stone-muted">There&rsquo;s no wrong way to sit with this.</span>
        <button
          type="button"
          onClick={held ? onRelease : onKeep}
          className="inline-flex min-h-[48px] items-center rounded-xl px-1 font-medium text-charcoal underline decoration-border-warm underline-offset-4 transition-colors hover:text-sage focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
        >
          {held ? "Back to today's verse" : 'Keep praying this one'}
        </button>
      </div>
    </section>
  );
}
