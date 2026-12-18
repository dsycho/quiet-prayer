import type { DurationMinutes, ScheduledCue, SessionCue } from '../types/prayer';

const MIN_SILENCE_SEC = 5;

/**
 * Builds a scheduled cue timeline whose total length matches `targetMinutes`.
 * Fixed voice and bell cues keep their estimatedSec; silence cues scale
 * proportionally according to their baseSec weights.
 */
export function buildScheduledTimeline(
  cues: SessionCue[],
  targetMinutes: DurationMinutes
): { items: ScheduledCue[]; totalSec: number } {
  const targetTotalSec = targetMinutes * 60;

  let fixedSec = 0;
  let totalBaseSilenceSec = 0;
  let silenceCount = 0;

  for (const cue of cues) {
    if (cue.type === 'silence') {
      totalBaseSilenceSec += Math.max(1, cue.baseSec);
      silenceCount += 1;
    } else {
      fixedSec += cue.estimatedSec;
    }
  }

  const availableSilenceSec = Math.max(
    silenceCount * MIN_SILENCE_SEC,
    targetTotalSec - fixedSec
  );

  // Allocate integer seconds proportionally so rounding never drifts from targetTotalSec.
  const silenceDurations: number[] = [];
  if (silenceCount > 0) {
    let allocated = 0;
    const rawSilences = cues
      .filter((c): c is Extract<SessionCue, { type: 'silence' }> => c.type === 'silence')
      .map((c) => (Math.max(1, c.baseSec) / totalBaseSilenceSec) * availableSilenceSec);

    rawSilences.forEach((raw, idx) => {
      if (idx === rawSilences.length - 1) {
        silenceDurations.push(Math.max(MIN_SILENCE_SEC, Math.round(availableSilenceSec - allocated)));
      } else {
        const rounded = Math.max(MIN_SILENCE_SEC, Math.round(raw));
        silenceDurations.push(rounded);
        allocated += rounded;
      }
    });
  }

  const items: ScheduledCue[] = [];
  let cursor = 0;
  let silenceIdx = 0;

  cues.forEach((cue, index) => {
    const durationSec =
      cue.type === 'silence' ? silenceDurations[silenceIdx++] : cue.estimatedSec;
    const startSec = cursor;
    const endSec = startSec + durationSec;
    items.push({
      index,
      cue,
      startSec,
      durationSec,
      endSec,
    });
    cursor = endSec;
  });

  return {
    items,
    totalSec: cursor,
  };
}

export function getActiveCueAtTime(
  items: ScheduledCue[],
  elapsedSec: number
): ScheduledCue | null {
  if (items.length === 0) return null;
  for (const item of items) {
    if (elapsedSec < item.endSec) {
      return item;
    }
  }
  return items[items.length - 1];
}

export function formatTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
