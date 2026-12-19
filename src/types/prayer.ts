export type DurationMinutes = 3 | 5 | 10;

export type BreathingPatternId = 'gentle' | 'box' | '478';

export type ScreenId = 'today' | 'right-now' | 'player';

export type SessionCategory = 'foundation' | 'right-now' | 'theme';

export type CheckInTag = 'peace' | 'presence' | 'connection';

export interface ScriptureAnchor {
  reference: string;
  text: string;
  translation: 'BSB';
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
}

export type SessionCue = VoiceCue | SilenceCue | BellCue;

export interface PrayerSession {
  id: string;
  category: SessionCategory;
  dayNumber?: number;
  title: string;
  focus: string;
  scripture: ScriptureAnchor;
  closingPrayerPrompt: string;
  closingPrayerStarter: string;
  defaultDurationMin: DurationMinutes;
  cues: SessionCue[];
}

export interface SessionsCatalog {
  courseTitle: string;
  traditionVoice: string;
  scripturePolicy: string;
  hymnCredit: string;
  foundations: PrayerSession[];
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
  completedSessionIds: string[];
  pausedDates: string[];
  reflections: Record<string, ReflectionEntry>;
  checkIns: Record<string, CheckInTag>;
  preferredDurationMin: DurationMinutes;
  ambientVolume: number;
  openEyesMode: boolean;
  voiceGuideEnabled: boolean;
  breathingPattern: BreathingPatternId;
}
