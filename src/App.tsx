import { useCallback, useEffect, useMemo, useState } from 'react';
import sessionsJson from './data/sessions.json';
import { PlayerScreen, type BreathPhraseOption } from './components/PlayerScreen';
import { RightNowScreen } from './components/RightNowScreen';
import { TodayScreen } from './components/TodayScreen';
import { WebsiteHome } from './components/WebsiteHome';
import { buildDailySession, getAppDate, getDailyDay } from './lib/dailyVerse';
import { startSessionPlaybackInGesture } from './lib/sessionMedia';
import {
  clearAllProgress,
  getLocalDateKey,
  loadProgress,
  markSessionCompleted,
  saveCheckInTag,
  saveReflectionNote,
  updatePreferences,
} from './lib/storage';
import type {
  BreathingPatternId,
  CheckInTag,
  DailyMode,
  DurationMinutes,
  PrayerProgress,
  PrayerSession,
  PrayerTrack,
  ScreenId,
  SessionsCatalog,
} from './types/prayer';

const catalog = sessionsJson as SessionsCatalog;
const allTrackSessions: PrayerSession[] = catalog.tracks.flatMap((t) => t.sessions);
const allSessions: PrayerSession[] = [
  ...allTrackSessions,
  ...catalog.rightNow,
  ...catalog.themes,
];

function findSessionById(id: string): PrayerSession | undefined {
  return allSessions.find((s) => s.id === id);
}

function findTrackById(id?: string): PrayerTrack | undefined {
  if (!id) return undefined;
  return catalog.tracks.find((t) => t.id === id);
}

// Breath Prayer Day 7 phrase options derived verbatim from Days 1–6
const breathPhraseChoices: BreathPhraseOption[] = (
  findTrackById('track-breath-prayer')?.sessions ?? []
)
  .filter((s) => Boolean(s.breathPhrase) && !s.allowPhraseChoice)
  .map((s) => ({
    id: s.id,
    label: `“${s.breathPhrase!.inhale} / ${s.breathPhrase!.exhale}” (${s.scripture.reference})`,
    phrase: s.breathPhrase!,
    scripture: s.scripture,
  }));

type AppRoute =
  | { view: 'website' }
  | { view: 'app'; screen: 'today' }
  | { view: 'app'; screen: 'right-now' }
  | { view: 'app'; screen: 'daily' }
  | { view: 'app'; screen: 'player'; session: PrayerSession };

interface RouteHistoryState {
  from?: string;
}

function normalizeHash(rawHash: string): string {
  return rawHash === '#' ? '' : rawHash;
}

function parseHashRoute(rawHash: string): AppRoute {
  const hash = rawHash.replace(/^#/, '');
  const isAppHash = hash === 'app' || hash.startsWith('app/');
  if (!isAppHash) {
    return { view: 'website' };
  }
  if (hash === 'app' || hash === 'app/' || hash === 'app/today') {
    return { view: 'app', screen: 'today' };
  }
  if (hash === 'app/right-now') {
    return { view: 'app', screen: 'right-now' };
  }
  if (hash === 'app/daily') {
    return { view: 'app', screen: 'daily' };
  }
  if (hash.startsWith('app/player/')) {
    const sessionId = decodeURIComponent(hash.slice('app/player/'.length));
    const found = findSessionById(sessionId);
    if (found) {
      return { view: 'app', screen: 'player', session: found };
    }
  }
  return { view: 'app', screen: 'today' };
}

function getHashForScreen(screen: ScreenId, sessionId?: string): string {
  if (screen === 'today') return '#app/today';
  if (screen === 'right-now') return '#app/right-now';
  return `#app/player/${encodeURIComponent(sessionId ?? catalog.tracks[0].sessions[0].id)}`;
}

function resolveDefaultDuration(
  session: PrayerSession,
  preferredDurationMin: DurationMinutes
): DurationMinutes {
  if (session.category === 'right-now') return 3;
  // Practicing Silence (10-min default track) always opens at 10 min initially
  if (session.defaultDurationMin === 10) return 10;
  if (session.category === 'theme') return session.defaultDurationMin;
  return preferredDurationMin;
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window === 'undefined' ? { view: 'website' } : parseHashRoute(window.location.hash)
  );
  const [returnScreen, setReturnScreen] = useState<'today' | 'right-now'>(() => {
    const initial =
      typeof window === 'undefined' ? { view: 'website' as const } : parseHashRoute(window.location.hash);
    if (initial.view === 'app' && initial.screen === 'player') {
      return initial.session.category === 'right-now' || initial.session.category === 'theme'
        ? 'right-now'
        : 'today';
    }
    return 'today';
  });
  const [progress, setProgress] = useState<PrayerProgress>(() => loadProgress());
  const [prestartState, setPrestartState] = useState<{
    prestarted: boolean;
    spokenCueIndex: number | null;
  }>({ prestarted: false, spokenCueIndex: null });
  const [playerDuration, setPlayerDuration] = useState<DurationMinutes>(() => {
    const initial =
      typeof window === 'undefined' ? { view: 'website' as const } : parseHashRoute(window.location.hash);
    const saved = loadProgress();
    if (initial.view === 'app' && initial.screen === 'player') {
      return resolveDefaultDuration(initial.session, saved.preferredDurationMin);
    }
    return saved.preferredDurationMin;
  });

  // Today's date for the daily verse; refreshed on navigation and when the app returns
  // to the foreground, but never while a daily session is open.
  const [appDate, setAppDate] = useState<Date>(() => getAppDate());
  const appDateKey = getLocalDateKey(appDate);

  const syncRouteFromLocation = useCallback((isPopOrHashNav = false) => {
    if (typeof window === 'undefined') return;
    const nextRoute = parseHashRoute(window.location.hash);

    if (isPopOrHashNav) {
      setPrestartState({ prestarted: false, spokenCueIndex: null });
    }

    setAppDate(getAppDate());
    if (nextRoute.view === 'app' && nextRoute.screen === 'daily') {
      setReturnScreen('today');
    }

    if (nextRoute.view === 'app' && nextRoute.screen === 'player') {
      const s = nextRoute.session;
      setReturnScreen(
        s.category === 'right-now' || s.category === 'theme' ? 'right-now' : 'today'
      );
      setPlayerDuration((prev) => resolveDefaultDuration(s, prev));
    }

    setRoute(nextRoute);
    if (nextRoute.view === 'app') {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.location.hash === '#app' || window.location.hash === '#app/') {
      window.history.replaceState(window.history.state, '', '#app/today');
    }
  }, []);

  useEffect(() => {
    const onNav = () => syncRouteFromLocation(true);
    window.addEventListener('popstate', onNav);
    window.addEventListener('hashchange', onNav);
    return () => {
      window.removeEventListener('popstate', onNav);
      window.removeEventListener('hashchange', onNav);
    };
  }, [syncRouteFromLocation]);

  const pushRoute = useCallback(
    (targetHash: string) => {
      if (typeof window === 'undefined') return;
      const from = normalizeHash(window.location.hash);
      const next = normalizeHash(targetHash);
      if (from === next) return;
      const url = next || window.location.pathname + window.location.search;
      window.history.pushState({ from } satisfies RouteHistoryState, '', url);
      syncRouteFromLocation(false);
    },
    [syncRouteFromLocation]
  );

  const navigateBackTo = useCallback(
    (targetHash: string) => {
      if (typeof window === 'undefined') return;
      const target = normalizeHash(targetHash);
      const state = window.history.state as RouteHistoryState | null;

      if (state && typeof state.from === 'string' && normalizeHash(state.from) === target) {
        window.history.back();
        return;
      }

      const nextState: RouteHistoryState =
        target === '' ? {} : state?.from !== undefined ? { from: state.from } : {};
      const url = target || window.location.pathname + window.location.search;
      window.history.replaceState(nextState, '', url);
      syncRouteFromLocation(true);
    },
    [syncRouteFromLocation]
  );

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      if (window.location.hash === '#app/daily') return; // don't swap the verse mid-session
      setAppDate(getAppDate());
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  const dailyDay = useMemo(
    () => getDailyDay(appDate, progress.heldDailyVerse),
    // appDate only matters by its calendar day
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [appDateKey, progress.heldDailyVerse]
  );

  const dailySession = useMemo(
    () => buildDailySession(dailyDay, progress.dailyMode),
    [dailyDay, progress.dailyMode]
  );

  const activeTrack = useMemo(
    () => findTrackById(progress.activeTrackId) ?? catalog.tracks[0],
    [progress.activeTrackId]
  );

  const completedTotalCount = useMemo(
    () => progress.completedSessionIds.length,
    [progress.completedSessionIds]
  );

  const handleSelectTrack = useCallback((trackId: string) => {
    setProgress((prev) => updatePreferences(prev, { activeTrackId: trackId }));
  }, []);

  const handleOpenTrackSession = useCallback(
    (session: PrayerSession) => {
      if (session.trackId && session.trackId !== progress.activeTrackId) {
        setProgress((prev) => updatePreferences(prev, { activeTrackId: session.trackId! }));
      }
      setReturnScreen('today');
      setPrestartState({ prestarted: false, spokenCueIndex: null });
      setPlayerDuration(resolveDefaultDuration(session, progress.preferredDurationMin));
      pushRoute(getHashForScreen('player', session.id));
    },
    [progress.activeTrackId, progress.preferredDurationMin, pushRoute]
  );

  const handleOpenUrgentReset = useCallback(
    (session: PrayerSession) => {
      const spokenCueIndex = startSessionPlaybackInGesture(
        session,
        progress.ambientVolume,
        progress.voiceGuideEnabled
      );
      setReturnScreen('right-now');
      setPrestartState({ prestarted: true, spokenCueIndex });
      setPlayerDuration(3);
      pushRoute(getHashForScreen('player', session.id));
    },
    [progress.ambientVolume, progress.voiceGuideEnabled, pushRoute]
  );

  const handleOpenSeasonTheme = useCallback(
    (session: PrayerSession) => {
      setReturnScreen('right-now');
      setPrestartState({ prestarted: false, spokenCueIndex: null });
      setPlayerDuration(session.defaultDurationMin);
      pushRoute(getHashForScreen('player', session.id));
    },
    [pushRoute]
  );

  const handleOpenSessionFromWebsite = useCallback(
    (session: PrayerSession) => {
      if (session.category === 'right-now') {
        handleOpenUrgentReset(session);
      } else if (session.category === 'theme') {
        handleOpenSeasonTheme(session);
      } else {
        handleOpenTrackSession(session);
      }
    },
    [handleOpenTrackSession, handleOpenUrgentReset, handleOpenSeasonTheme]
  );

  const handleOpenTrackFromWebsite = useCallback(
    (track: PrayerTrack) => {
      handleSelectTrack(track.id);
      const nextInTrack =
        track.sessions.find((s) => !progress.completedSessionIds.includes(s.id)) ??
        track.sessions[0];
      handleOpenTrackSession(nextInTrack);
    },
    [handleSelectTrack, handleOpenTrackSession, progress.completedSessionIds]
  );

  const handleClearData = useCallback(() => {
    setProgress(clearAllProgress());
  }, []);

  const handleChangeDailyMode = useCallback((dailyMode: DailyMode) => {
    setProgress((prev) => updatePreferences(prev, { dailyMode }));
  }, []);

  const handleOpenDaily = useCallback(() => {
    setReturnScreen('today');
    setPrestartState({ prestarted: false, spokenCueIndex: null });
    setPlayerDuration(progress.preferredDurationMin);
    pushRoute('#app/daily');
  }, [progress.preferredDurationMin, pushRoute]);

  const handleKeepDaily = useCallback(() => {
    const { entry, dateKey } = dailyDay;
    setProgress((prev) =>
      updatePreferences(prev, {
        heldDailyVerse: {
          reference: entry.reference,
          text: entry.text,
          breathPhrase: entry.breathPhrase,
          since: dateKey,
        },
      })
    );
  }, [dailyDay]);

  const handleReleaseDaily = useCallback(() => {
    setProgress((prev) => updatePreferences(prev, { heldDailyVerse: null }));
  }, []);

  const handleChangeDuration = useCallback((minutes: DurationMinutes) => {
    setPlayerDuration(minutes);
    setProgress((prev) => updatePreferences(prev, { preferredDurationMin: minutes }));
  }, []);

  const handleChangeAmbientVolume = useCallback((volume: number) => {
    setProgress((prev) => updatePreferences(prev, { ambientVolume: volume }));
  }, []);

  const handleToggleOpenEyesMode = useCallback((openEyesMode: boolean) => {
    setProgress((prev) => updatePreferences(prev, { openEyesMode }));
  }, []);

  const handleToggleVoiceGuide = useCallback((voiceGuideEnabled: boolean) => {
    setProgress((prev) => updatePreferences(prev, { voiceGuideEnabled }));
  }, []);

  const handleChangeBreathingPattern = useCallback(
    (breathingPattern: BreathingPatternId) => {
      setProgress((prev) => updatePreferences(prev, { breathingPattern }));
    },
    []
  );

  const handleSelectBreathPhrase = useCallback((chosenBreathPhraseId: string) => {
    setProgress((prev) => updatePreferences(prev, { chosenBreathPhraseId }));
  }, []);

  const handleCompleteSession = useCallback((sessionId: string) => {
    setProgress((prev) => markSessionCompleted(prev, sessionId));
  }, []);

  const handleSaveReflection = useCallback((sessionId: string, note: string) => {
    setProgress((prev) => saveReflectionNote(prev, sessionId, note));
  }, []);

  const handleSaveCheckIn = useCallback((sessionId: string, tag: CheckInTag) => {
    setProgress((prev) => saveCheckInTag(prev, sessionId, tag));
  }, []);

  if (route.view === 'website') {
    return (
      <WebsiteHome
        courseTitle={catalog.courseTitle}
        tracks={catalog.tracks}
        rightNow={catalog.rightNow}
        themes={catalog.themes}
        completedCount={completedTotalCount}
        onOpenApp={() => pushRoute('#app/today')}
        onStartSession={handleOpenSessionFromWebsite}
        onOpenTrack={handleOpenTrackFromWebsite}
      />
    );
  }

  if (route.screen === 'right-now') {
    return (
      <RightNowScreen
        resets={catalog.rightNow}
        themes={catalog.themes}
        completedSessionIds={progress.completedSessionIds}
        onSelectUrgentReset={handleOpenUrgentReset}
        onSelectSeasonTheme={handleOpenSeasonTheme}
        onBackToToday={() => navigateBackTo('#app/today')}
      />
    );
  }

  if (route.screen === 'player' || route.screen === 'daily') {
    const activeSession = route.screen === 'daily' ? dailySession : route.session;
    const sessionTrack = findTrackById(activeSession.trackId);
    return (
      <PlayerScreen
        key={activeSession.id}
        session={activeSession}
        trackShortTitle={sessionTrack?.shortTitle}
        trackDayCount={sessionTrack?.sessions.length}
        breathPhraseChoices={breathPhraseChoices}
        chosenBreathPhraseId={progress.chosenBreathPhraseId}
        initialDurationMin={playerDuration}
        prestartedInGesture={prestartState.prestarted}
        prestartedSpokenCueIndex={prestartState.spokenCueIndex}
        ambientVolume={progress.ambientVolume}
        openEyesMode={progress.openEyesMode}
        voiceGuideEnabled={progress.voiceGuideEnabled}
        breathingPattern={progress.breathingPattern}
        savedReflection={progress.reflections[activeSession.id]?.note ?? ''}
        savedCheckIn={progress.checkIns[activeSession.id]}
        backLabel={returnScreen === 'right-now' ? 'Right Now' : 'Today'}
        onBack={() => {
          setPrestartState({ prestarted: false, spokenCueIndex: null });
          navigateBackTo(returnScreen === 'right-now' ? '#app/right-now' : '#app/today');
        }}
        onChangeDuration={handleChangeDuration}
        onChangeAmbientVolume={handleChangeAmbientVolume}
        onToggleOpenEyesMode={handleToggleOpenEyesMode}
        onToggleVoiceGuide={handleToggleVoiceGuide}
        onChangeBreathingPattern={handleChangeBreathingPattern}
        onSelectBreathPhrase={handleSelectBreathPhrase}
        onCompleteSession={handleCompleteSession}
        onSaveReflection={handleSaveReflection}
        onSaveCheckIn={handleSaveCheckIn}
      />
    );
  }

  return (
    <TodayScreen
      tracks={catalog.tracks}
      activeTrack={activeTrack}
      progress={progress}
      dailyDay={dailyDay}
      prayedDailyToday={progress.completedSessionIds.includes(dailySession.id)}
      onStartSession={handleOpenTrackSession}
      onSelectTrack={handleSelectTrack}
      onOpenRightNow={() => pushRoute('#app/right-now')}
      onOpenWebsite={() => navigateBackTo('')}
      onClearData={handleClearData}
      onChangeDailyMode={handleChangeDailyMode}
      onBeginDaily={handleOpenDaily}
      onKeepDaily={handleKeepDaily}
      onReleaseDaily={handleReleaseDaily}
    />
  );
}
