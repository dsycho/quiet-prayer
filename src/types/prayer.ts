export type DurationMinutes = 3 | 5 | 10;

export type ScreenId = 'today' | 'right-now' | 'player';

export type SessionCategory = 'foundation' | 'right-now';

export type CheckInTag = 'peace' | 'presence' | 'connection';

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
  defaultDurationMin: DurationMinutes;
  cues: SessionCue[];
}

export interface UpcomingTheme {
  id: string;
  title: string;
  summary: string;
  cadenceNote: string;
  status: 'planned';
}

export interface SessionsCatalog {
  courseTitle: string;
  traditionVoice: string;
  scripturePolicy: string;
  foundations: PrayerSession[];
  rightNow: PrayerSession[];
  upcomingThemes: UpcomingTheme[];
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
}
