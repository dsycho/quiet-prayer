export type DurationMinutes = 3 | 5 | 10;

export type BreathingPatternId = 'gentle' | 'box' | '478';

export type ScreenId = 'today' | 'right-now' | 'player';

export type SessionCategory = 'foundation' | 'track' | 'right-now' | 'theme';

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
}
