import type {
  BreathingPatternId,
  CheckInTag,
  DailyMode,
  DurationMinutes,
  HeldDailyVerse,
  PrayerProgress,
} from '../types/prayer';

const STORAGE_KEY = 'quiet_prayer_progress_v1';

export const DEFAULT_PROGRESS: PrayerProgress = {
  activeTrackId: 'track-foundations',
  completedSessionIds: [],
  pausedDates: [],
  reflections: {},
  checkIns: {},
  preferredDurationMin: 5,
  ambientVolume: 0.35,
  openEyesMode: false,
  voiceGuideEnabled: true,
  breathingPattern: 'gentle',
  chosenBreathPhraseId: 'breath-01',
  dailyMode: 'read',
  heldDailyVerse: null,
};

const DAILY_MODES: DailyMode[] = ['read', 'breathe', 'word', 'silence'];

function parseHeldDailyVerse(value: unknown): HeldDailyVerse | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Partial<HeldDailyVerse>;
  const phrase = v.breathPhrase;
  if (
    typeof v.reference !== 'string' ||
    typeof v.text !== 'string' ||
    typeof v.since !== 'string' ||
    !phrase ||
    typeof phrase.inhale !== 'string' ||
    typeof phrase.exhale !== 'string'
  ) {
    return null;
  }
  return {
    reference: v.reference,
    text: v.text,
    breathPhrase: { inhale: phrase.inhale, exhale: phrase.exhale },
    since: v.since,
  };
}

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function loadProgress(): PrayerProgress {
  if (typeof window === 'undefined') return DEFAULT_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<PrayerProgress>;

    const duration =
      parsed.preferredDurationMin === 3 ||
      parsed.preferredDurationMin === 5 ||
      parsed.preferredDurationMin === 10
        ? parsed.preferredDurationMin
        : DEFAULT_PROGRESS.preferredDurationMin;

    const volume =
      typeof parsed.ambientVolume === 'number' &&
      Number.isFinite(parsed.ambientVolume)
        ? Math.max(0, Math.min(1, parsed.ambientVolume))
        : DEFAULT_PROGRESS.ambientVolume;

    const breathingPattern: BreathingPatternId =
      parsed.breathingPattern === 'gentle' ||
      parsed.breathingPattern === 'box' ||
      parsed.breathingPattern === '478'
        ? parsed.breathingPattern
        : DEFAULT_PROGRESS.breathingPattern;

    return {
      activeTrackId:
        typeof parsed.activeTrackId === 'string' && parsed.activeTrackId.length > 0
          ? parsed.activeTrackId
          : DEFAULT_PROGRESS.activeTrackId,
      completedSessionIds: Array.isArray(parsed.completedSessionIds)
        ? parsed.completedSessionIds.filter((id): id is string => typeof id === 'string')
        : [],
      pausedDates: Array.isArray(parsed.pausedDates)
        ? parsed.pausedDates.filter((d): d is string => typeof d === 'string')
        : [],
      reflections:
        parsed.reflections && typeof parsed.reflections === 'object'
          ? parsed.reflections
          : {},
      checkIns:
        parsed.checkIns && typeof parsed.checkIns === 'object'
          ? parsed.checkIns
          : {},
      preferredDurationMin: duration,
      ambientVolume: volume,
      openEyesMode: Boolean(parsed.openEyesMode),
      voiceGuideEnabled:
        typeof parsed.voiceGuideEnabled === 'boolean'
          ? parsed.voiceGuideEnabled
          : DEFAULT_PROGRESS.voiceGuideEnabled,
      breathingPattern,
      chosenBreathPhraseId:
        typeof parsed.chosenBreathPhraseId === 'string' &&
        parsed.chosenBreathPhraseId.length > 0
          ? parsed.chosenBreathPhraseId
          : DEFAULT_PROGRESS.chosenBreathPhraseId,
      dailyMode: DAILY_MODES.includes(parsed.dailyMode as DailyMode)
        ? (parsed.dailyMode as DailyMode)
        : DEFAULT_PROGRESS.dailyMode,
      heldDailyVerse: parseHeldDailyVerse(parsed.heldDailyVerse),
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(progress: PrayerProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export function markSessionCompleted(
  current: PrayerProgress,
  sessionId: string
): PrayerProgress {
  const today = getLocalDateKey();
  const completedSessionIds = current.completedSessionIds.includes(sessionId)
    ? current.completedSessionIds
    : [...current.completedSessionIds, sessionId];
  const pausedDates = current.pausedDates.includes(today)
    ? current.pausedDates
    : [...current.pausedDates, today];

  const updated: PrayerProgress = {
    ...current,
    completedSessionIds,
    pausedDates,
  };
  saveProgress(updated);
  return updated;
}

export function saveReflectionNote(
  current: PrayerProgress,
  sessionId: string,
  note: string
): PrayerProgress {
  const trimmed = note.trim();
  const nextReflections = { ...current.reflections };
  if (trimmed.length === 0) {
    delete nextReflections[sessionId];
  } else {
    nextReflections[sessionId] = {
      note: trimmed,
      updatedAt: new Date().toISOString(),
    };
  }

  const updated: PrayerProgress = {
    ...current,
    reflections: nextReflections,
  };
  saveProgress(updated);
  return updated;
}

export function saveCheckInTag(
  current: PrayerProgress,
  sessionId: string,
  tag: CheckInTag
): PrayerProgress {
  const updated: PrayerProgress = {
    ...current,
    checkIns: {
      ...current.checkIns,
      [sessionId]: tag,
    },
  };
  saveProgress(updated);
  return updated;
}

export function updatePreferences(
  current: PrayerProgress,
  patch: Partial<{
    activeTrackId: string;
    preferredDurationMin: DurationMinutes;
    ambientVolume: number;
    openEyesMode: boolean;
    voiceGuideEnabled: boolean;
    breathingPattern: BreathingPatternId;
    chosenBreathPhraseId: string;
    dailyMode: DailyMode;
    heldDailyVerse: HeldDailyVerse | null;
  }>
): PrayerProgress {
  const updated: PrayerProgress = {
    ...current,
    ...patch,
  };
  saveProgress(updated);
  return updated;
}

export function clearAllProgress(): PrayerProgress {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  return { ...DEFAULT_PROGRESS };
}
