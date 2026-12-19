import { useId } from 'react';
import { DAILY_MODE_OPTIONS } from '../lib/dailyVerse';
import type { DailyMode } from '../types/prayer';

interface PrayModePickerProps {
  mode: DailyMode;
  label: string;
  onChange: (mode: DailyMode) => void;
}

/** The four ways to pray a verse: Read & rest, Breathe it, Stay with a word, Just silence. */
export function PrayModePicker({ mode, label, onChange }: PrayModePickerProps) {
  const labelId = useId();
  const active = DAILY_MODE_OPTIONS.find((m) => m.id === mode) ?? DAILY_MODE_OPTIONS[0];

  return (
    <div>
      <p id={labelId} className="text-xs font-medium text-stone-muted">
        {label}
      </p>
      <div role="group" aria-labelledby={labelId} className="mt-2 grid grid-cols-2 gap-2">
        {DAILY_MODE_OPTIONS.map((opt) => {
          const pressed = opt.id === active.id;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={pressed}
              onClick={() => onChange(opt.id)}
              className={`min-h-[48px] rounded-xl border px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage ${
                pressed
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
        {active.hint}
      </p>
    </div>
  );
}
