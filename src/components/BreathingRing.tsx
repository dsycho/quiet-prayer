import { formatTime } from '../lib/timeline';

interface BreathingRingProps {
  progress: number; // 0 to 1
  elapsedSec: number;
  remainingSec: number;
  isPlaying: boolean;
  isFinished: boolean;
  openEyesMode: boolean;
  cueKind: 'voice' | 'silence' | 'bell' | 'idle';
}

export function BreathingRing({
  progress,
  elapsedSec,
  remainingSec,
  isPlaying,
  isFinished,
  openEyesMode,
  cueKind,
}: BreathingRingProps) {
  const size = 200;
  const strokeWidth = 5;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, progress));
  const strokeDashoffset = circumference * (1 - clamped);

  // Active ~6 breaths/min (~0.1 Hz) cycle: 4.5s inhale, 5.5s exhale
  const cyclePos = elapsedSec % 10;
  const breathCue = cyclePos < 4.5 ? 'Inhale slowly' : 'Exhale gently';

  const statusText = isFinished
    ? 'Complete'
    : !isPlaying
      ? progress > 0
        ? 'Paused'
        : 'Ready'
      : cueKind === 'silence'
        ? breathCue
        : cueKind === 'bell'
          ? 'Closing'
          : 'Listening';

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

        {/* Inner rhythmic breathing circle (~6 breaths/min, 10s cycle) */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius - 16}
          fill={openEyesMode ? 'url(#openEyesGlow)' : '#E5ECE5'}
          className={
            isPlaying && !isFinished
              ? 'animate-breathe-6bpm'
              : 'opacity-45 transition-opacity duration-700'
          }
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
        <span className="mt-1 text-xs font-medium tracking-widest uppercase text-stone-muted">
          {statusText}
        </span>
        {openEyesMode && !isFinished && (
          <span className="mt-1 text-[11px] font-medium text-sage">
            Eyes open · 6/min pace
          </span>
        )}
      </div>
    </div>
  );
}
