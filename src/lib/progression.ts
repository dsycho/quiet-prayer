import type { PrayerSession, PrayerTrack } from '../types/prayer';

export function isTrackCompleted(
  track: PrayerTrack,
  completedSessionIds: string[]
): boolean {
  return (
    track.sessions.length > 0 &&
    track.sessions.every((s) => completedSessionIds.includes(s.id))
  );
}

/**
 * Sequential track unlocking: Track 1 is always unlocked; Track K unlocks
 * once every day in Track K-1 has been completed.
 */
export function isTrackUnlocked(
  tracks: PrayerTrack[],
  trackId: string,
  completedSessionIds: string[]
): boolean {
  const idx = tracks.findIndex((t) => t.id === trackId);
  if (idx <= 0) return true;
  return isTrackCompleted(tracks[idx - 1], completedSessionIds);
}

export function getTrackLockReason(
  tracks: PrayerTrack[],
  trackId: string,
  completedSessionIds: string[]
): string | null {
  const idx = tracks.findIndex((t) => t.id === trackId);
  if (idx <= 0) return null;
  if (isTrackCompleted(tracks[idx - 1], completedSessionIds)) return null;
  return `Complete ${tracks[idx - 1].shortTitle} first`;
}

/**
 * Sequential day unlocking inside tracks:
 * - Right Now resets and Seasons themes are always unlocked for immediate care.
 * - Day 1 of an unlocked track is unlocked; Day N unlocks once Day N-1 is completed.
 */
export function isSessionUnlocked(
  tracks: PrayerTrack[],
  session: PrayerSession,
  completedSessionIds: string[]
): boolean {
  if (
    session.category === 'right-now' ||
    session.category === 'theme' ||
    session.category === 'daily'
  ) {
    return true;
  }
  const track = tracks.find((t) => t.id === session.trackId);
  if (!track) return true;
  if (!isTrackUnlocked(tracks, track.id, completedSessionIds)) {
    return false;
  }
  const dayIdx = track.sessions.findIndex((s) => s.id === session.id);
  if (dayIdx <= 0) return true;
  return completedSessionIds.includes(track.sessions[dayIdx - 1].id);
}

export function getSessionLockReason(
  tracks: PrayerTrack[],
  session: PrayerSession,
  completedSessionIds: string[]
): string | null {
  if (
    session.category === 'right-now' ||
    session.category === 'theme' ||
    session.category === 'daily'
  ) {
    return null;
  }
  const track = tracks.find((t) => t.id === session.trackId);
  if (!track) return null;
  const trackReason = getTrackLockReason(tracks, track.id, completedSessionIds);
  if (trackReason) return trackReason;
  const dayIdx = track.sessions.findIndex((s) => s.id === session.id);
  if (dayIdx <= 0) return null;
  const prev = track.sessions[dayIdx - 1];
  if (completedSessionIds.includes(prev.id)) return null;
  return `Complete Day ${prev.dayNumber ?? dayIdx} first`;
}

export function getLatestUnlockedTrack(
  tracks: PrayerTrack[],
  completedSessionIds: string[]
): PrayerTrack {
  for (const track of tracks) {
    if (
      isTrackUnlocked(tracks, track.id, completedSessionIds) &&
      !isTrackCompleted(track, completedSessionIds)
    ) {
      return track;
    }
  }
  return tracks[tracks.length - 1] ?? tracks[0];
}
