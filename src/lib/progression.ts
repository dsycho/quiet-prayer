import type { PrayerSession, PrayerTrack } from '../types/prayer';

/*
 * Tracks are a guided path, not a gate:
 * - Foundations (the first track) is always open. Once it is finished, any
 *   other track can be chosen next, in any order.
 * - Inside a track, days open one at a time: every day up to one past the
 *   furthest day prayed.
 * - A track with any day prayed stays open, so progress made with "Pray it
 *   now" (for someone whose saved progress was lost) keeps opening the way.
 * - Today's verse, Right Now resets and Scripture for every moment are never
 *   locked.
 * The screens decide how locked items look; none of this blocks a link.
 */

export function isTrackCompleted(
  track: PrayerTrack,
  completedSessionIds: string[]
): boolean {
  return (
    track.sessions.length > 0 &&
    track.sessions.every((s) => completedSessionIds.includes(s.id))
  );
}

function furthestPrayedIndex(track: PrayerTrack, completedSessionIds: string[]): number {
  let furthest = -1;
  track.sessions.forEach((s, i) => {
    if (completedSessionIds.includes(s.id)) furthest = i;
  });
  return furthest;
}

export function isTrackUnlocked(
  tracks: PrayerTrack[],
  trackId: string,
  completedSessionIds: string[]
): boolean {
  const idx = tracks.findIndex((t) => t.id === trackId);
  if (idx <= 0) return true;
  if (furthestPrayedIndex(tracks[idx], completedSessionIds) >= 0) return true;
  return isTrackCompleted(tracks[0], completedSessionIds);
}

export function getTrackLockReason(
  tracks: PrayerTrack[],
  trackId: string,
  completedSessionIds: string[]
): string | null {
  if (isTrackUnlocked(tracks, trackId, completedSessionIds)) return null;
  return `Opens after ${tracks[0].shortTitle}`;
}

export function isSessionUnlocked(
  tracks: PrayerTrack[],
  session: PrayerSession,
  completedSessionIds: string[]
): boolean {
  if (session.category !== 'foundation' && session.category !== 'track') return true;
  const track = tracks.find((t) => t.id === session.trackId);
  if (!track) return true;
  if (!isTrackUnlocked(tracks, track.id, completedSessionIds)) return false;
  const dayIdx = track.sessions.findIndex((s) => s.id === session.id);
  return dayIdx <= furthestPrayedIndex(track, completedSessionIds) + 1;
}

export function getSessionLockReason(
  tracks: PrayerTrack[],
  session: PrayerSession,
  completedSessionIds: string[]
): string | null {
  if (isSessionUnlocked(tracks, session, completedSessionIds)) return null;
  const track = tracks.find((t) => t.id === session.trackId);
  if (!track) return null;
  const trackReason = getTrackLockReason(tracks, track.id, completedSessionIds);
  if (trackReason) return trackReason;
  const dayIdx = track.sessions.findIndex((s) => s.id === session.id);
  const prev = track.sessions[dayIdx - 1];
  return `Opens after Day ${prev?.dayNumber ?? dayIdx}`;
}

/**
 * The day to pray next in a track: the first unprayed day after the furthest
 * one prayed, else the first unprayed day, else Day 1 (the track is finished).
 */
export function getNextSession(
  track: PrayerTrack,
  completedSessionIds: string[]
): PrayerSession {
  const notDone = (s: PrayerSession) => !completedSessionIds.includes(s.id);
  const furthest = furthestPrayedIndex(track, completedSessionIds);
  return (
    track.sessions.slice(furthest + 1).find(notDone) ??
    track.sessions.find(notDone) ??
    track.sessions[0]
  );
}
