import { useRef } from 'react';
import { BREATHING_PATTERNS } from '../lib/breathing';
import { useDialogFocus } from '../lib/useDialogFocus';
import type { VoiceOption } from '../lib/voiceGuide';
import type { BreathingPatternId, DurationMinutes } from '../types/prayer';

interface SessionOptionsSheetProps {
  durationMin: DurationMinutes;
  breathingPattern: BreathingPatternId;
  ambientVolume: number;
  voiceGuideEnabled: boolean;
  hasStudioVoice?: boolean;
  openEyesMode: boolean;
  voiceOptions: VoiceOption[];
  selectedVoiceName: string;
  onChangeDuration: (minutes: DurationMinutes) => void;
  onChangeBreathingPattern: (pattern: BreathingPatternId) => void;
  onChangeAmbientVolume: (volume: number) => void;
  onToggleVoiceGuide: (enabled: boolean) => void;
  onSelectVoice: (name: string) => void;
  onToggleOpenEyesMode: (enabled: boolean) => void;
  onClose: () => void;
}

const DURATION_OPTIONS: DurationMinutes[] = [3, 5, 10];

export function SessionOptionsSheet({
  durationMin,
  breathingPattern,
  ambientVolume,
  voiceGuideEnabled,
  hasStudioVoice = false,
  openEyesMode,
  voiceOptions,
  selectedVoiceName,
  onChangeDuration,
  onChangeBreathingPattern,
  onChangeAmbientVolume,
  onToggleVoiceGuide,
  onSelectVoice,
  onToggleOpenEyesMode,
  onClose,
}: SessionOptionsSheetProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  useDialogFocus(panelRef, closeBtnRef, onClose);

  const hymnPercent = Math.round(ambientVolume * 100);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-options-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/40 p-4 sm:items-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className="max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-border-warm bg-paper p-6 shadow-lg"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-wider uppercase text-sage">
              Remembered on this device
            </p>
            <h2
              id="session-options-title"
              className="mt-0.5 font-serif text-2xl font-normal text-charcoal"
            >
              Session options
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close session options"
            className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl text-stone-muted transition-colors hover:bg-surface hover:text-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
          >
            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
            </svg>
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* Duration */}
          <div>
            <p id="opt-duration-label" className="mb-1.5 text-xs font-medium text-charcoal">
              Session length
            </p>
            <div
              role="group"
              aria-labelledby="opt-duration-label"
              className="grid grid-cols-3 gap-2 rounded-2xl bg-surface p-1.5"
            >
              {DURATION_OPTIONS.map((minutes) => {
                const selected = durationMin === minutes;
                return (
                  <button
                    key={minutes}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onChangeDuration(minutes)}
                    className={`min-h-[48px] rounded-xl text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage ${
                      selected
                        ? 'bg-card text-charcoal shadow-xs ring-2 ring-sage'
                        : 'text-stone-muted hover:text-charcoal'
                    }`}
                  >
                    {minutes} min
                  </button>
                );
              })}
            </div>
          </div>

          {/* Breathing pace */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span id="opt-breath-label" className="font-medium text-charcoal">
                Breathing pace
              </span>
              <span className="text-[11px] text-stone-muted">Skip holds if tight</span>
            </div>
            <div
              role="group"
              aria-labelledby="opt-breath-label"
              className="grid grid-cols-3 gap-2 rounded-2xl bg-surface p-1.5"
            >
              {BREATHING_PATTERNS.map((pattern) => {
                const selected = breathingPattern === pattern.id;
                return (
                  <button
                    key={pattern.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onChangeBreathingPattern(pattern.id)}
                    className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl px-2 py-1 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage ${
                      selected
                        ? 'bg-card text-charcoal shadow-xs ring-2 ring-sage'
                        : 'text-stone-muted hover:text-charcoal'
                    }`}
                  >
                    <span className="text-xs font-semibold leading-tight">
                      {pattern.shortLabel}
                    </span>
                    <span className="text-[11px] leading-tight text-stone-muted">
                      {pattern.subLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ambient hymn pad */}
          <div className="rounded-2xl border border-border-warm bg-card px-4 pt-3 pb-2">
            <div className="flex items-center justify-between gap-2 text-xs font-medium">
              <label htmlFor="opt-hymn-volume" className="text-charcoal">
                Ambient hymn pad{' '}
                <span className="font-normal text-stone-muted">(Be Thou My Vision)</span>
              </label>
              <span className="shrink-0 tabular-nums text-stone-muted">
                {hymnPercent === 0 ? 'Off' : `${hymnPercent}%`}
              </span>
            </div>
            <input
              id="opt-hymn-volume"
              type="range"
              min={0}
              max={100}
              step={5}
              value={hymnPercent}
              onChange={(e) => onChangeAmbientVolume(Number(e.target.value) / 100)}
              aria-label="Ambient hymn pad volume"
              className="ambient-slider"
            />
          </div>

          {/* Voice guide & Open-eyes toggles */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={voiceGuideEnabled}
                onClick={() => onToggleVoiceGuide(!voiceGuideEnabled)}
                className={`flex min-h-[48px] items-center justify-center rounded-xl border px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage ${
                  voiceGuideEnabled
                    ? 'border-sage bg-sage-soft text-charcoal'
                    : 'border-border-warm bg-card text-stone-muted hover:text-charcoal'
                }`}
              >
                Spoken guide: {voiceGuideEnabled ? 'On' : 'Off'}
              </button>
              <button
                type="button"
                aria-pressed={openEyesMode}
                onClick={() => onToggleOpenEyesMode(!openEyesMode)}
                className={`flex min-h-[48px] items-center justify-center rounded-xl border px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage ${
                  openEyesMode
                    ? 'border-sage bg-sage-soft text-charcoal'
                    : 'border-border-warm bg-card text-stone-muted hover:text-charcoal'
                }`}
              >
                Eyes open: {openEyesMode ? 'On' : 'Off'}
              </button>
            </div>

            {voiceGuideEnabled && hasStudioVoice && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-border-warm bg-card px-3.5 py-3">
                <span className="text-xs font-medium text-stone-muted">Guide voice</span>
                <span className="text-xs font-medium text-charcoal">Recorded calm guide</span>
              </div>
            )}

            {voiceGuideEnabled && !hasStudioVoice && voiceOptions.length > 1 && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-border-warm bg-card px-3.5 py-0.5">
                <label htmlFor="opt-voice-select" className="shrink-0 text-xs font-medium text-stone-muted">
                  Guide voice
                </label>
                <select
                  id="opt-voice-select"
                  value={selectedVoiceName}
                  onChange={(e) => onSelectVoice(e.target.value)}
                  className="min-w-[140px] max-w-[210px] rounded-lg bg-transparent px-2 py-4 text-right text-xs leading-4 font-medium text-charcoal focus:outline-2 focus-visible:outline-offset-0 focus-visible:outline-sage"
                >
                  {voiceOptions.map((opt) => (
                    <option key={opt.name} value={opt.name}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 flex min-h-[48px] w-full items-center justify-center rounded-xl bg-sage px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-sage-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
        >
          Done
        </button>
      </div>
    </div>
  );
}
