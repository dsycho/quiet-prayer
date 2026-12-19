import { useEffect, useState } from 'react';
import { getBreathingPattern, getBreathingState } from '../lib/breathing';
import { formatTime } from '../lib/timeline';
import type { BreathingPatternId, BreathPhrase } from '../types/prayer';

interface BreathingRingProps {
  progress: number; // 0 to 1
  elapsedSec: number;
  remainingSec: number;
  isPlaying: boolean;
  isFinished: boolean;
  openEyesMode: boolean;
  breathingPattern: BreathingPatternId;
  breathPhrase?: BreathPhrase;
  cueKind: 'voice' | 'silence' | 'bell' | 'idle';
  size?: number;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  return reduced;
}

export function BreathingRing({
  progress,
  elapsedSec,
  remainingSec,
  isPlaying,
  isFinished,
  openEyesMode,
  breathingPattern,
  breathPhrase,
  cueKind,
  size = 204,
}: BreathingRingProps) {
  const prefersReducedMotion = usePrefersReducedMotion();

  const isCompact = size <= 160;
  const strokeWidth = isCompact ? 4 : 5;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, progress));
  const strokeDashoffset = circumference * (1 - clamped);

  const patternDef = getBreathingPattern(breathingPattern);
  const breath = getBreathingState(breathingPattern, elapsedSec);

  const activeScale =
    prefersReducedMotion || !isPlaying || isFinished
      ? 0.9
      : 0.8 + breath.expansion * 0.24;
  const activeOpacity =
    prefersReducedMotion || !isPlaying || isFinished
      ? 0.44
      : 0.36 + breath.expansion * 0.38;

  const isInhaleHalf = breath.phase.kind === 'inhale' || breath.phase.kind === 'hold-in';

  const statusText = isFinished
    ? 'Complete'
    : !isPlaying
      ? progress > 0
        ? 'Paused'
        : 'Ready'
      : cueKind === 'bell'
        ? 'Chime'
        : `${breath.phase.label} · ${breath.phaseRemainingSec}`;

  const subText = isFinished
    ? ''
    : openEyesMode
      ? `Eyes open · ${patternDef.shortLabel}`
      : isCompact
        ? patternDef.shortLabel
        : `${patternDef.shortLabel} (${patternDef.subLabel})`;

  const activePhraseLine = breathPhrase
    ? isInhaleHalf
      ? breathPhrase.inhale
      : breathPhrase.exhale
    : null;

  return (
    <div className="flex flex-col items-center">
      <div
        className="relative flex items-center justify-center select-none"
        style={{ width: size, height: size }}
        role="img"
        aria-label={`Session progress ${Math.round(clamped * 100)} percent, ${formatTime(remainingSec)} remaining, ${statusText}`}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="openEyesGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#EFE3CE" stopOpacity="0.95" />
              <stop offset="65%" stopColor="#E5ECE5" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#F7F4EE" stopOpacity="0" />
            </radialGradient>
          </defs>

          <circle
            cx={size / 2}
            cy={size / 2}
            r={Math.max(10, radius - (isCompact ? 12 : 16))}
            fill={openEyesMode ? 'url(#openEyesGlow)' : '#E5ECE5'}
            style={{
              transform: `scale(${activeScale.toFixed(4)})`,
              transformOrigin: 'center',
              opacity: activeOpacity,
              transition: prefersReducedMotion
                ? 'none'
                : 'transform 140ms linear, opacity 140ms linear',
            }}
          />

          {openEyesMode && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={Math.max(8, radius - (isCompact ? 22 : 30))}
              fill="none"
              stroke="#C9B99B"
              strokeWidth={1.5}
              strokeDasharray="3 5"
              opacity="0.7"
            />
          )}

          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#DDD6C9"
            strokeWidth={strokeWidth}
          />

          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#4F6351"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-[stroke-dashoffset] duration-300 ease-linear"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span
            className={`${
              isCompact ? 'text-xl' : 'text-3xl'
            } font-normal tracking-tight text-charcoal tabular-nums`}
          >
            {formatTime(remainingSec)}
          </span>
          <span
            className={`mt-0.5 ${
              isCompact ? 'text-[10px]' : 'text-xs'
            } font-semibold tracking-widest uppercase text-sage tabular-nums`}
          >
            {statusText}
          </span>
          {subText && (
            <span
              className={`mt-0.5 ${
                isCompact ? 'text-[10px]' : 'text-[11px]'
              } font-medium text-stone-muted`}
            >
              {subText}
            </span>
          )}
        </div>
      </div>

      {/* Live two-part Breath Prayer phrase synced to in-breath / out-breath */}
      {activePhraseLine && !isFinished && (
        <div
          className="mt-3 min-h-[28px] text-center"
          aria-live="off"
        >
          <p className="font-serif text-base italic text-charcoal">
            {isPlaying ? (
              <>
                <span className="mr-1.5 font-sans text-[10px] font-semibold tracking-wider uppercase not-italic text-sage">
                  {isInhaleHalf ? 'In' : 'Out'}
                </span>
                “{activePhraseLine}”
              </>
            ) : (
              <span className="text-sm text-stone-muted">
                “{breathPhrase?.inhale}” / “{breathPhrase?.exhale}”
              </span>
            )}
          </p>
        </div>
      )}
    </div>
  );
}
