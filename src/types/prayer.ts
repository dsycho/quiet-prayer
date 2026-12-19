export type DurationMinutes = 3 | 5 | 10;

export type BreathingPatternId = 'gentle' | 'box' | '478';

export type ScreenId = 'today' | 'right-now' | 'player';

export type SessionCategory = 'foundation' | 'track' | 'right-now' | 'theme' | 'daily';

/** How someone chooses to pray Today's verse. */
export type DailyMode = 'read' | 'breathe' | 'word' | 'silence';

export type CheckInTag = 'peace' | 'presence' | 'connection';

export interface ScriptureAnchor {
  reference: string;
  text: string;
  translation: 'BSB';
  /** True for full-passage tracks like Lectio Divina (Psalm 23) */
  isPassage?: boolean;
}

export interface BreathPhrase {
  inhale: string;
  exhale: string;
}

export interface VoiceCue {
  type: 'voice';
  text: string;
  audioSrc: string | null;
  estimatedSec: number;
}

export interface SilenceCue {
  type: 'silence';
  baseSec: number;
}

export interface BellCue {
  type: 'bell';
  estimatedSec: number;
  /** Soft midpoint chime during long silences (e.g., Practicing Silence) */
  soft?: boolean;
}

export type SessionCue = VoiceCue | SilenceCue | BellCue;

export interface PrayerSession {
  id: string;
  category: SessionCategory;
  trackId?: string;
  dayNumber?: number;
  title: string;
  focus: string;
  scripture: ScriptureAnchor;
  breathPhrase?: BreathPhrase;
  /** True on Breath Prayer Day 7 where the user chooses one phrase from Days 1–6 */
  allowPhraseChoice?: boolean;
  closingPrayerPrompt: string;
  closingPrayerStarter: string;
  defaultDurationMin: DurationMinutes;
  cues: SessionCue[];
  /** Small line under the Player title (used by Today's verse, e.g. "Friday · Advent, week 3") */
  badgeLabel?: string;
}

/** One day's verse in src/data/daily.json */
export interface DailyEntry {
  reference: string;
  text: string;
  breathPhrase: BreathPhrase;
  /** Name of a special day, e.g. "Good Friday" */
  title?: string;
  /** Spoken opening for a special day */
  intro?: string;
}

/** A verse someone chose to keep praying ("Keep praying this one") */
export interface HeldDailyVerse {
  reference: string;
  text: string;
  breathPhrase: BreathPhrase;
  /** Local date key (YYYY-MM-DD) when they started keeping it */
  since: string;
}

export interface PrayerTrack {
  id: string;
  order: number;
  title: string;
  shortTitle: string;
  tagline: string;
  defaultDurationMin: DurationMinutes;
  eveningSuggested?: boolean;
  sessions: PrayerSession[];
}

export interface SessionsCatalog {
  courseTitle: string;
  traditionVoice: string;
  scripturePolicy: string;
  hymnCredit: string;
  tracks: PrayerTrack[];
  rightNow: PrayerSession[];
  themes: PrayerSession[];
}

export interface ScheduledCue {
  index: number;
  cue: SessionCue;
  startSec: number;
  durationSec: number;
  endSec: number;
}

export interface ReflectionEntry {
  note: string;
  updatedAt: string;
}

export interface PrayerProgress {
  activeTrackId: string;
  completedSessionIds: string[];
  pausedDates: string[];
  reflections: Record<string, ReflectionEntry>;
  checkIns: Record<string, CheckInTag>;
  preferredDurationMin: DurationMinutes;
  ambientVolume: number;
  openEyesMode: boolean;
  voiceGuideEnabled: boolean;
  breathingPattern: BreathingPatternId;
  chosenBreathPhraseId: string;
  dailyMode: DailyMode;
  heldDailyVerse: HeldDailyVerse | null;
}
