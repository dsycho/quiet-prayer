import { getBreathingPattern, getBreathingState } from '../lib/breathing';
import { formatTime } from '../lib/timeline';
import type { BreathingPatternId } from '../types/prayer';

interface BreathingRingProps {
  progress: number; // 0 to 1
  elapsedSec: number;
  remainingSec: number;
  isPlaying: boolean;
  isFinished: boolean;
  openEyesMode: boolean;
  breathingPattern: BreathingPatternId;
  cueKind: 'voice' | 'silence' | 'bell' | 'idle';
}

export function BreathingRing({
  progress,
  elapsedSec,
  remainingSec,
  isPlaying,
  isFinished,
  openEyesMode,
  breathingPattern,
  cueKind,
}: BreathingRingProps) {
  const size = 200;
  const strokeWidth = 5;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, progress));
  const strokeDashoffset = circumference * (1 - clamped);

  const patternDef = getBreathingPattern(breathingPattern);
  const breath = getBreathingState(breathingPattern, elapsedSec);

  // Smooth synced breathing radius & opacity driven directly by selected pattern
  const activeScale = isPlaying && !isFinished ? 0.8 + breath.expansion * 0.24 : 0.9;
  const activeOpacity = isPlaying && !isFinished ? 0.36 + breath.expansion * 0.38 : 0.42;

  const statusText = isFinished
    ? 'Complete'
    : !isPlaying
      ? progress > 0
        ? 'Paused'
        : 'Ready'
      : cueKind === 'bell'
        ? 'Closing'
        : `${breath.phase.label} · ${breath.phaseRemainingSec}`;

  const subText = isFinished
    ? ''
    : openEyesMode
      ? `Eyes open · ${patternDef.shortLabel}`
      : `${patternDef.shortLabel} (${patternDef.subLabel})`;

  return (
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

        {/* Inner breathing circle synced to 6/min, Box (4-4-4-4), or 4-7-8 */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius - 16}
          fill={openEyesMode ? 'url(#openEyesGlow)' : '#E5ECE5'}
          style={{
            transform: `scale(${activeScale.toFixed(4)})`,
            transformOrigin: 'center',
            opacity: activeOpacity,
            transition: 'transform 140ms linear, opacity 140ms linear',
          }}
        />

        {/* Steady open-eyes focal ring when Open-Eyes Mode is enabled */}
        {openEyesMode && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius - 30}
            fill="none"
            stroke="#C9B99B"
            strokeWidth={1.5}
            strokeDasharray="3 5"
            opacity="0.7"
          />
        )}

        {/* Outer track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#DDD6C9"
          strokeWidth={strokeWidth}
        />

        {/* Progress arc */}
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
        <span className="text-3xl font-normal tracking-tight text-charcoal tabular-nums">
          {formatTime(remainingSec)}
        </span>
        <span className="mt-1 text-xs font-semibold tracking-widest uppercase text-sage tabular-nums">
          {statusText}
        </span>
        {subText && (
          <span className="mt-1 text-[11px] font-medium text-stone-muted">
            {subText}
          </span>
        )}
      </div>
    </div>
  );
}
