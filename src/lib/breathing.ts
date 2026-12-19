import type { BreathingPatternId } from '../types/prayer';

export type BreathPhaseKind = 'inhale' | 'hold-in' | 'exhale' | 'hold-out';

export interface BreathPhase {
  kind: BreathPhaseKind;
  label: string;
  durationSec: number;
}

export interface BreathingPatternDef {
  id: BreathingPatternId;
  shortLabel: string;
  subLabel: string;
  description: string;
  phases: BreathPhase[];
  cycleSec: number;
}

export const BREATHING_PATTERNS: BreathingPatternDef[] = [
  {
    id: 'gentle',
    shortLabel: '6/min',
    subLabel: '4.5 · 5.5',
    description: 'Unhurried 6 breaths per minute with no breath holds.',
    phases: [
      { kind: 'inhale', label: 'Inhale', durationSec: 4.5 },
      { kind: 'exhale', label: 'Exhale', durationSec: 5.5 },
    ],
    cycleSec: 10,
  },
  {
    id: 'box',
    shortLabel: 'Box',
    subLabel: '4-4-4-4',
    description: 'Four seconds each: inhale, hold, exhale, rest.',
    phases: [
      { kind: 'inhale', label: 'Inhale', durationSec: 4 },
      { kind: 'hold-in', label: 'Hold', durationSec: 4 },
      { kind: 'exhale', label: 'Exhale', durationSec: 4 },
      { kind: 'hold-out', label: 'Rest', durationSec: 4 },
    ],
    cycleSec: 16,
  },
  {
    id: '478',
    shortLabel: '4-7-8',
    subLabel: 'Calm',
    description: 'Inhale 4s, gentle hold 7s, long exhale 8s to settle tension.',
    phases: [
      { kind: 'inhale', label: 'Inhale', durationSec: 4 },
      { kind: 'hold-in', label: 'Hold', durationSec: 7 },
      { kind: 'exhale', label: 'Exhale', durationSec: 8 },
    ],
    cycleSec: 19,
  },
];

export function getBreathingPattern(id: BreathingPatternId): BreathingPatternDef {
  return BREATHING_PATTERNS.find((p) => p.id === id) ?? BREATHING_PATTERNS[0];
}

export interface BreathingVisualState {
  phase: BreathPhase;
  phaseRemainingSec: number;
  /** Smooth 0..1 lung fullness: 0 = empty, 1 = full */
  expansion: number;
}

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

export function getBreathingState(
  patternId: BreathingPatternId,
  elapsedSec: number
): BreathingVisualState {
  const pattern = getBreathingPattern(patternId);
  const pos = ((elapsedSec % pattern.cycleSec) + pattern.cycleSec) % pattern.cycleSec;

  let cursor = 0;
  for (const phase of pattern.phases) {
    const end = cursor + phase.durationSec;
    if (pos < end || phase === pattern.phases[pattern.phases.length - 1]) {
      const localElapsed = Math.max(0, Math.min(phase.durationSec, pos - cursor));
      const progress = phase.durationSec > 0 ? localElapsed / phase.durationSec : 0;
      const phaseRemainingSec = Math.max(1, Math.ceil(phase.durationSec - localElapsed));

      let expansion = 0;
      if (phase.kind === 'inhale') {
        expansion = easeInOutSine(progress);
      } else if (phase.kind === 'hold-in') {
        expansion = 1;
      } else if (phase.kind === 'exhale') {
        expansion = 1 - easeInOutSine(progress);
      } else {
        expansion = 0;
      }

      return { phase, phaseRemainingSec, expansion };
    }
    cursor = end;
  }

  return {
    phase: pattern.phases[0],
    phaseRemainingSec: Math.ceil(pattern.phases[0].durationSec),
    expansion: 0,
  };
}
