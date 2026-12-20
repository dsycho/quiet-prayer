import { useRef } from 'react';
import { useDialogFocus } from '../lib/useDialogFocus';
import { CrisisLine } from './CrisisLine';

interface GroundingDrawerProps {
  onClose: () => void;
}

const GROUNDING_STEPS = [
  'Keep your eyes open and look gently around the room.',
  'Notice three ordinary shapes or colors near you.',
  'Listen quietly for five sounds—near or far.',
  'Feel the solid weight of your feet on the floor and the chair beneath you.',
  'If an anxious or unwanted thought shows up, remember: a passing thought is not a choice. You can stop here for today.',
];

export function GroundingDrawer({ onClose }: GroundingDrawerProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  useDialogFocus(panelRef, closeBtnRef, onClose);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="grounding-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/40 p-3 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className="flex max-h-[92dvh] w-full max-w-md flex-col overflow-y-auto rounded-2xl border border-border-warm bg-paper shadow-lg"
      >
        {/* The steps scroll and the crisis line and the way back stay in view. On a very short
            screen or with large text, the whole panel scrolls instead, so nothing is cut off. */}
        <div className="min-h-[8rem] overflow-y-auto px-5 pt-5 pb-3 sm:px-6 sm:pt-6 sm:pb-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold tracking-wider uppercase text-sage">
                Open-eyes grounding
              </p>
              <h2
                id="grounding-title"
                className="mt-1 font-serif text-2xl font-normal text-charcoal"
              >
                Take a steadying pause
              </h2>
            </div>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close grounding guide"
              className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl text-stone-muted transition-colors hover:bg-surface hover:text-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
            >
              <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
              </svg>
            </button>
          </div>

          <p className="mt-1.5 text-sm leading-relaxed text-stone-muted">
            Stillness can sometimes let buried tension surface. You never need to push through discomfort.
          </p>

          <ol className="mt-3 space-y-2">
            {GROUNDING_STEPS.map((step, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 rounded-xl border border-border-warm bg-card px-3 py-2 text-sm leading-snug text-charcoal"
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sage-soft text-xs font-semibold text-sage">
                  {idx + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>

          <p className="mt-3 text-xs leading-relaxed text-stone-muted">
            This app supports everyday prayer and is not a substitute for clinical care (such as ERP
            for OCD or trauma therapy).
          </p>
        </div>

        <div className="shrink-0 border-t border-border-warm/80 px-5 pt-2.5 pb-4 sm:px-6 sm:pt-3 sm:pb-5">
          <CrisisLine />
          <button
            type="button"
            onClick={onClose}
            className="mt-2 flex min-h-[48px] w-full items-center justify-center rounded-xl bg-sage px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-sage-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
          >
            Back to prayer
          </button>
        </div>
      </div>
    </div>
  );
}
