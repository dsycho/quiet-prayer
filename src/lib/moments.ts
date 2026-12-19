import momentsJson from '../data/moments.json';
import { DAILY_MODE_OPTIONS, VERSE_CLOSINGS, buildVerseCues } from './dailyVerse';
import type { DailyMode, MomentGroup, MomentTheme, MomentVerse, PrayerSession } from '../types/prayer';

/** Scripture for every moment: themes in four groups, each with several BSB verses. */
export const MOMENT_GROUPS: MomentGroup[] = (momentsJson as unknown as { groups: MomentGroup[] }).groups;

export const MOMENT_THEMES: MomentTheme[] = MOMENT_GROUPS.flatMap((g) => g.themes);

export const MOMENT_VERSE_COUNT = MOMENT_THEMES.reduce((n, t) => n + t.verses.length, 0);

export function findMomentTheme(id: string): MomentTheme | undefined {
  return MOMENT_THEMES.find((t) => t.id === id);
}

export function findMomentGroup(themeId: string): MomentGroup | undefined {
  return MOMENT_GROUPS.find((g) => g.themes.some((t) => t.id === themeId));
}

/** "1 Corinthians 13:4–7" → "1-corinthians-13-4-7" */
export function verseSlug(reference: string): string {
  return reference
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function findMomentVerse(theme: MomentTheme, slug: string): MomentVerse | undefined {
  return theme.verses.find((v) => verseSlug(v.reference) === slug);
}

export function momentHash(themeId: string, verse?: MomentVerse): string {
  return verse ? `#app/moment/${themeId}/${verseSlug(verse.reference)}` : `#app/moment/${themeId}`;
}

/** One id per verse (not per way of praying), so "prayed before" and notes stay with the verse. */
export function momentSessionId(themeId: string, verse: MomentVerse): string {
  return `moment-${themeId}-${verseSlug(verse.reference)}`;
}

/**
 * The eight single-verse themes this replaced, mapped to where each verse lives now,
 * so saved links (#app/player/theme-joy) and earlier check marks keep working.
 */
export const LEGACY_THEME_SESSIONS: Record<string, { themeId: string; reference: string }> = {
  'theme-joy': { themeId: 'joy', reference: 'Psalm 16:11' },
  'theme-grief': { themeId: 'grief', reference: 'Isaiah 43:2' },
  'theme-depression': { themeId: 'low', reference: 'Psalm 42:11' },
  'theme-fear': { themeId: 'fear', reference: 'Isaiah 41:10' },
  'theme-peace': { themeId: 'peace', reference: 'Isaiah 26:3' },
  'theme-forgiveness': { themeId: 'forgiveness', reference: 'Psalm 103:12' },
  'theme-uncertainty': { themeId: 'waiting', reference: 'Psalm 27:14' },
  'theme-weakness': { themeId: 'weariness', reference: '2 Corinthians 12:9' },
};

export function isMomentVersePrayed(
  theme: MomentTheme,
  verse: MomentVerse,
  completedSessionIds: string[]
): boolean {
  if (completedSessionIds.includes(momentSessionId(theme.id, verse))) return true;
  return Object.entries(LEGACY_THEME_SESSIONS).some(
    ([legacyId, home]) =>
      home.themeId === theme.id &&
      home.reference === verse.reference &&
      completedSessionIds.includes(legacyId)
  );
}

export function countPrayedVerses(theme: MomentTheme, completedSessionIds: string[]): number {
  return theme.verses.filter((v) => isMomentVersePrayed(theme, v, completedSessionIds)).length;
}

export function buildMomentSession(theme: MomentTheme, verse: MomentVerse, mode: DailyMode): PrayerSession {
  const modeInfo = DAILY_MODE_OPTIONS.find((m) => m.id === mode) ?? DAILY_MODE_OPTIONS[0];
  return {
    id: momentSessionId(theme.id, verse),
    category: 'theme',
    title: theme.title,
    badgeLabel: 'Scripture for every moment',
    focus: modeInfo.hint,
    scripture: { reference: verse.reference, text: verse.text, translation: 'BSB' },
    breathPhrase: mode === 'breathe' ? verse.breathPhrase : undefined,
    closingPrayerPrompt: VERSE_CLOSINGS[mode].prompt,
    closingPrayerStarter: VERSE_CLOSINGS[mode].starter,
    defaultDurationMin: 5,
    cues: buildVerseCues(verse, theme.intro, mode),
  };
}
