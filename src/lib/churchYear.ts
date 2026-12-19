/**
 * The Western church year, computed from the date alone (no network, no data).
 *
 * Seasons:
 *   Advent         4th Sunday before Christmas → Dec 24
 *   Christmas      Dec 25 → Jan 5
 *   Epiphany       Jan 6 → the day before Ash Wednesday
 *   Lent           Ash Wednesday (Easter − 46) → the day before Palm Sunday
 *   Holy Week      Palm Sunday (Easter − 7) → Holy Saturday
 *   Easter         Easter Sunday → Pentecost (Easter + 49)
 *   Ordinary Time  the day after Pentecost → the day before Advent
 */

export type SeasonId =
  | 'advent'
  | 'christmas'
  | 'epiphany'
  | 'lent'
  | 'holy-week'
  | 'easter'
  | 'ordinary';

export type SpecialDayId =
  | 'christmas-day'
  | 'epiphany'
  | 'ash-wednesday'
  | 'easter-day'
  | 'ascension'
  | 'pentecost'
  | 'christ-the-king';

export interface ChurchDay {
  season: SeasonId;
  /** Days since the season began (0 = its first day). */
  dayOfSeason: number;
  /** Week of the season, counted from its first Sunday; null when weeks aren't named. */
  week: number | null;
  special: SpecialDayId | null;
  /** 0 = Sunday … 6 = Saturday */
  weekday: number;
}

const MS_PER_DAY = 86_400_000;

/** Whole days since 1970-01-01 for a calendar date (immune to time zones and DST). */
function dayNumber(year: number, monthIndex: number, day: number): number {
  return Math.round(Date.UTC(year, monthIndex, day) / MS_PER_DAY);
}

function weekdayOf(n: number): number {
  return new Date(n * MS_PER_DAY).getUTCDay();
}

/** Easter Sunday (Gregorian), by the anonymous Gregorian algorithm. */
export function easterDayNumber(year: number): number {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3 = March, 4 = April
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return dayNumber(year, month - 1, day);
}

/** First Sunday of Advent: the fourth Sunday before Christmas Day. */
export function adventStartDayNumber(year: number): number {
  const christmas = dayNumber(year, 11, 25);
  const w = weekdayOf(christmas);
  const sundayBeforeChristmas = christmas - (w === 0 ? 7 : w);
  return sundayBeforeChristmas - 21;
}

export function getChurchDay(date: Date): ChurchDay {
  const year = date.getFullYear();
  const n = dayNumber(year, date.getMonth(), date.getDate());
  const weekday = weekdayOf(n);

  const advent = adventStartDayNumber(year);
  const christmas = dayNumber(year, 11, 25);
  const epiphany = dayNumber(year, 0, 6);
  const easter = easterDayNumber(year);
  const ashWednesday = easter - 46;
  const firstSundayOfLent = easter - 42;
  const palmSunday = easter - 7;
  const ascension = easter + 39;
  const pentecost = easter + 49;
  const christTheKing = advent - 7;

  let season: SeasonId;
  let start: number;
  let week: number | null = null;

  if (n >= christmas) {
    season = 'christmas';
    start = christmas;
  } else if (n >= advent) {
    season = 'advent';
    start = advent;
    week = Math.floor((n - advent) / 7) + 1;
  } else if (n < epiphany) {
    season = 'christmas';
    start = dayNumber(year - 1, 11, 25);
  } else if (n < ashWednesday) {
    season = 'epiphany';
    start = epiphany;
  } else if (n < palmSunday) {
    season = 'lent';
    start = ashWednesday;
    week = n >= firstSundayOfLent ? Math.floor((n - firstSundayOfLent) / 7) + 1 : null;
  } else if (n < easter) {
    season = 'holy-week';
    start = palmSunday;
  } else if (n <= pentecost) {
    season = 'easter';
    start = easter;
    week = Math.floor((n - easter) / 7) + 1;
  } else {
    season = 'ordinary';
    start = pentecost + 1;
  }

  const specials: [number, SpecialDayId][] = [
    [christmas, 'christmas-day'],
    [epiphany, 'epiphany'],
    [ashWednesday, 'ash-wednesday'],
    [easter, 'easter-day'],
    [ascension, 'ascension'],
    [pentecost, 'pentecost'],
    [christTheKing, 'christ-the-king'],
  ];
  const special = specials.find(([day]) => day === n)?.[1] ?? null;

  return { season, dayOfSeason: n - start, week, special, weekday };
}
