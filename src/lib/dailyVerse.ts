import dailyJson from '../data/daily.json';
import { getChurchDay, type ChurchDay, type SeasonId, type SpecialDayId } from './churchYear';
import { getLocalDateKey } from './storage';
import type {
  BellCue,
  DailyEntry,
  DailyMode,
  HeldDailyVerse,
  PrayerSession,
  SessionCue,
  SilenceCue,
  VoiceCue,
} from '../types/prayer';

interface DailyCatalog {
  seasons: Record<SeasonId, DailyEntry[]>;
  specialDays: Record<SpecialDayId, DailyEntry>;
}

const catalog = dailyJson as unknown as DailyCatalog;

export interface SeasonInfo {
  label: string;
  /** Short line shown on the Today screen */
  line: string;
  /** Spoken at the start of a session */
  intro: string;
  /** Muted church-season color, readable as small text on the card background */
  color: string;
}

const PURPLE = '#5E4F7A';
const GOLD = '#866427';
const RED = '#8A3B3B';
const GREEN = '#4F6351';

export const SEASONS: Record<SeasonId, SeasonInfo> = {
  advent: {
    label: 'Advent',
    line: 'Waiting for the light.',
    intro: 'This is Advent, the season of waiting for Jesus to come.',
    color: PURPLE,
  },
  christmas: {
    label: 'Christmas',
    line: 'God with us.',
    intro: 'This is Christmas, when we remember that God came near.',
    color: GOLD,
  },
  epiphany: {
    label: 'Epiphany',
    line: 'Light for everyone.',
    intro: 'This is the season after Epiphany, when the light of Jesus shines for the whole world.',
    color: GREEN,
  },
  lent: {
    label: 'Lent',
    line: 'Coming home. Nothing to prove.',
    intro: 'This is Lent, a season of coming home to God. There is nothing to prove here.',
    color: PURPLE,
  },
  'holy-week': {
    label: 'Holy Week',
    line: 'Walking with Jesus to the cross.',
    intro: 'This is Holy Week. We walk with Jesus toward the cross.',
    color: RED,
  },
  easter: {
    label: 'Easter',
    line: 'Christ is risen.',
    intro: 'This is the Easter season. Christ is risen.',
    color: GOLD,
  },
  ordinary: {
    label: 'Ordinary Time',
    line: 'Growing in everyday faith.',
    intro: 'This is Ordinary Time, when faith grows quietly in everyday life.',
    color: GREEN,
  },
};

export const DAILY_MODE_OPTIONS: { id: DailyMode; label: string; hint: string }[] = [
  { id: 'read', label: 'Read & rest', hint: 'Hear the verse twice, then rest in it.' },
  { id: 'breathe', label: 'Breathe it', hint: 'Pray a few of its words in rhythm with your breath.' },
  { id: 'word', label: 'Stay with a word', hint: 'Notice one word that stays with you, and rest there.' },
  { id: 'silence', label: 'Just silence', hint: 'Hear it once, then quiet, with a soft bell halfway.' },
];

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export interface DailyDay {
  dateKey: string;
  churchDay: ChurchDay;
  season: SeasonInfo;
  /** e.g. "Friday · Advent, week 3", or a special day's name like "Good Friday" */
  label: string;
  color: string;
  /** The calendar's verse for today */
  todaysEntry: DailyEntry;
  /** What to pray: the kept verse if someone is keeping one, otherwise today's */
  entry: DailyEntry;
  held: HeldDailyVerse | null;
}

/**
 * Today's date for the daily verse. A `?date=YYYY-MM-DD` query lets you preview
 * any day of the church year (it only changes which verse is shown).
 */
export function getAppDate(): Date {
  if (typeof window !== 'undefined') {
    const param = new URLSearchParams(window.location.search).get('date');
    const m = param?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) {
      const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
      if (!Number.isNaN(d.getTime())) return d;
    }
  }
  return new Date();
}

export function getDailyDay(date: Date, held: HeldDailyVerse | null): DailyDay {
  const churchDay = getChurchDay(date);
  const season = SEASONS[churchDay.season];
  const list = catalog.seasons[churchDay.season];
  const todaysEntry = churchDay.special
    ? catalog.specialDays[churchDay.special]
    : list[churchDay.dayOfSeason % list.length];

  const weekdayName = WEEKDAYS[churchDay.weekday];
  const label =
    todaysEntry.title ??
    (churchDay.week
      ? `${weekdayName} · ${season.label}, week ${churchDay.week}`
      : `${weekdayName} · ${season.label}`);

  const entry: DailyEntry = held
    ? { reference: held.reference, text: held.text, breathPhrase: held.breathPhrase }
    : todaysEntry;

  return {
    dateKey: getLocalDateKey(date),
    churchDay,
    season,
    label,
    color: churchDay.special === 'pentecost' ? RED : season.color,
    todaysEntry,
    entry,
    held,
  };
}

/** "1 Corinthians 13:4" → "First Corinthians chapter 13, verse 4" (for the spoken voice). */
export function spokenReference(reference: string): string {
  const m = reference.match(/^(?:([123]) )?(.+?) (\d+):(\d+)(?:[–-](\d+))?$/);
  if (!m) return reference;
  const [, num, book, chapter, first, last] = m;
  const ordinal = num ? `${['First', 'Second', 'Third'][Number(num) - 1]} ` : '';
  const chapterWord = book === 'Psalm' ? '' : ' chapter';
  const verses = last ? `verses ${first} to ${last}` : `verse ${first}`;
  return `${ordinal}${book}${chapterWord} ${chapter}, ${verses}`;
}

/** Small-caps LORD/GOD are read aloud as ordinary words. */
function spoken(text: string): string {
  return text.replace(/\bLORD\b/g, 'Lord').replace(/\bGOD\b/g, 'God');
}

function estimateSec(text: string): number {
  const words = text.trim().split(/\s+/).length;
  const sentences = (text.match(/[.!?]/g) ?? []).length;
  return Math.ceil(words / 1.9 + sentences * 0.6 + 2);
}

const voice = (text: string): VoiceCue => ({
  type: 'voice',
  text,
  audioSrc: null,
  estimatedSec: estimateSec(text),
});
const silence = (baseSec: number): SilenceCue => ({ type: 'silence', baseSec });
const bell = (): BellCue => ({ type: 'bell', estimatedSec: 5 });
const softBell = (): BellCue => ({ type: 'bell', estimatedSec: 3, soft: true });

/** The spoken session for one verse, in any of the four ways to pray. `intro` opens it. */
export function buildVerseCues(
  entry: Pick<DailyEntry, 'reference' | 'text' | 'breathPhrase'>,
  intro: string,
  mode: DailyMode
): SessionCue[] {
  const hear = `Hear ${spokenReference(entry.reference)}. ${spoken(entry.text)}`;
  const inhale = spoken(entry.breathPhrase.inhale);
  const exhale = spoken(entry.breathPhrase.exhale);
  const opening = voice(`${intro} Let your shoulders drop and your breathing slow.`);

  switch (mode) {
    case 'breathe':
      return [
        opening,
        silence(20),
        voice(hear),
        silence(15),
        voice(
          `Now pray a few of its words with your breath, following the ring. Breathing in: ${inhale}. Breathing out: ${exhale}.`
        ),
        silence(100),
        voice(`If your thoughts drift, simply come back with the next breath. ${inhale}. ${exhale}.`),
        silence(100),
        voice('Let the words rest now, and breathe naturally.'),
        bell(),
      ];
    case 'word':
      return [
        opening,
        silence(20),
        voice(hear),
        silence(25),
        voice(
          'Read it again slowly, on the screen or in your heart. Notice one word or phrase that stays with you. There is no right one.'
        ),
        silence(60),
        voice('Rest with that word. Let it be your prayer, without adding anything.'),
        silence(120),
        voice('Gently let the word go. You can come back to it anytime.'),
        bell(),
      ];
    case 'silence':
      return [
        opening,
        silence(15),
        voice(`${hear} Now rest in silence. A soft bell will ring halfway.`),
        silence(150),
        softBell(),
        silence(150),
        bell(),
      ];
    case 'read':
    default:
      return [
        opening,
        silence(20),
        voice(hear),
        silence(30),
        voice(`Once more, slowly. ${spoken(entry.text)}`),
        silence(90),
        voice("If your mind wanders, there's nothing to fix. Come back to any word from the verse."),
        silence(90),
        voice('Take one more slow breath, and let these words go with you.'),
        bell(),
      ];
  }
}

export const VERSE_CLOSINGS: Record<DailyMode, { prompt: string; starter: string }> = {
  read: {
    prompt: 'Tell God one honest thing this verse stirred in you, or simply rest.',
    starter: 'Lord, as I hear these words...',
  },
  breathe: {
    prompt: 'Carry this phrase into your day. It can return whenever you need it.',
    starter: 'Lord, as I breathe these words...',
  },
  word: {
    prompt: 'Tell God which word stayed with you, or simply rest with it.',
    starter: 'Lord, the word that stayed with me is...',
  },
  silence: {
    prompt: 'Rest a moment longer, or offer God one quiet word.',
    starter: 'Lord...',
  },
};

export function buildDailySession(day: DailyDay, mode: DailyMode): PrayerSession {
  const specialTitle = day.held ? undefined : day.todaysEntry.title;
  const modeInfo = DAILY_MODE_OPTIONS.find((m) => m.id === mode) ?? DAILY_MODE_OPTIONS[0];
  return {
    id: `daily-${day.dateKey}`,
    category: 'daily',
    title: specialTitle ?? "Today's verse",
    badgeLabel: specialTitle ? day.season.label : day.label,
    focus: modeInfo.hint,
    scripture: {
      reference: day.entry.reference,
      text: day.entry.text,
      translation: 'BSB',
    },
    breathPhrase: mode === 'breathe' ? day.entry.breathPhrase : undefined,
    closingPrayerPrompt: VERSE_CLOSINGS[mode].prompt,
    closingPrayerStarter: VERSE_CLOSINGS[mode].starter,
    defaultDurationMin: 5,
    cues: buildVerseCues(day.entry, day.todaysEntry.intro ?? day.season.intro, mode),
  };
}
