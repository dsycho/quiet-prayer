import { useCallback, useEffect, useMemo, useState } from 'react';
import sessionsJson from './data/sessions.json';
import { PlayerScreen } from './components/PlayerScreen';
import { RightNowScreen } from './components/RightNowScreen';
import { TodayScreen } from './components/TodayScreen';
import { WebsiteHome } from './components/WebsiteHome';
import { startSessionPlaybackInGesture } from './lib/sessionMedia';
import {
  clearAllProgress,
  loadProgress,
  markSessionCompleted,
  saveCheckInTag,
  saveReflectionNote,
  updatePreferences,
} from './lib/storage';
import type {
  BreathingPatternId,
  CheckInTag,
  DurationMinutes,
  PrayerProgress,
  PrayerSession,
  ScreenId,
  SessionsCatalog,
} from './types/prayer';

const catalog = sessionsJson as SessionsCatalog;
const allSessions: PrayerSession[] = [
  ...catalog.foundations,
  ...catalog.rightNow,
  ...catalog.themes,
];

function findSessionById(id: string): PrayerSession | undefined {
  return allSessions.find((s) => s.id === id);
}

type AppRoute =
  | { view: 'website' }
  | { view: 'app'; screen: 'today' }
  | { view: 'app'; screen: 'right-now' }
  | { view: 'app'; screen: 'player'; session: PrayerSession };

interface RouteHistoryState {
  from?: string;
}

function normalizeHash(rawHash: string): string {
  return rawHash === '#' ? '' : rawHash;
}

function parseHashRoute(rawHash: string): AppRoute {
  const hash = rawHash.replace(/^#/, '');
  // Only treat exact "app" or "app/..." as app routes so website anchors like #approach stay on the website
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
  return `#app/player/${encodeURIComponent(sessionId ?? catalog.foundations[0].id)}`;
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window === 'undefined' ? { view: 'website' } : parseHashRoute(window.location.hash)
  );
  const [returnScreen, setReturnScreen] = useState<'today' | 'right-now'>(() => {
    const initial =
      typeof window === 'undefined' ? { view: 'website' as const } : parseHashRoute(window.location.hash);
    if (initial.view === 'app' && initial.screen === 'player') {
      return initial.session.category === 'foundation' ? 'today' : 'right-now';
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
    if (initial.view === 'app' && initial.screen === 'player') {
      return initial.session.category === 'foundation'
        ? loadProgress().preferredDurationMin
        : initial.session.defaultDurationMin;
    }
    return loadProgress().preferredDurationMin;
  });

  const syncRouteFromLocation = useCallback((isPopOrHashNav = false) => {
    if (typeof window === 'undefined') return;
    const nextRoute = parseHashRoute(window.location.hash);

    if (isPopOrHashNav) {
      // Never auto-start audio when returning via browser Back/Forward
      setPrestartState({ prestarted: false, spokenCueIndex: null });
    }

    if (nextRoute.view === 'app' && nextRoute.screen === 'player') {
      setReturnScreen(nextRoute.session.category === 'foundation' ? 'today' : 'right-now');
      setPlayerDuration((prev) =>
        nextRoute.session.category === 'foundation'
          ? prev
          : nextRoute.session.defaultDurationMin
      );
    }

    setRoute(nextRoute);
    if (nextRoute.view === 'app') {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, []);

  // Normalize bare #app into #app/today in-place while preserving any existing state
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

      // Preserve the ancestor `from` when replacing sideways (e.g. Website -> Day 3 -> Today -> About -> Website)
      const nextState: RouteHistoryState =
        target === '' ? {} : state?.from !== undefined ? { from: state.from } : {};
      const url = target || window.location.pathname + window.location.search;
      window.history.replaceState(nextState, '', url);
      syncRouteFromLocation(true);
    },
    [syncRouteFromLocation]
  );

  const nextFoundationSession = useMemo(() => {
    const firstIncomplete = catalog.foundations.find(
      (session) => !progress.completedSessionIds.includes(session.id)
    );
    return firstIncomplete ?? catalog.foundations[catalog.foundations.length - 1];
  }, [progress.completedSessionIds]);

  const completedFoundationCount = useMemo(
    () =>
      catalog.foundations.filter((s) => progress.completedSessionIds.includes(s.id)).length,
    [progress.completedSessionIds]
  );

  const handleOpenFoundation = useCallback(
    (session: PrayerSession) => {
      setReturnScreen('today');
      setPrestartState({ prestarted: false, spokenCueIndex: null });
      setPlayerDuration(progress.preferredDurationMin);
      pushRoute(getHashForScreen('player', session.id));
    },
    [progress.preferredDurationMin, pushRoute]
  );

  // Start audio & voice synchronously inside the tap gesture so iOS Safari plays immediately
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
      if (session.category === 'foundation') {
        handleOpenFoundation(session);
      } else if (session.category === 'right-now') {
        handleOpenUrgentReset(session);
      } else {
        handleOpenSeasonTheme(session);
      }
    },
    [handleOpenFoundation, handleOpenUrgentReset, handleOpenSeasonTheme]
  );

  const handleClearData = useCallback(() => {
    setProgress(clearAllProgress());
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
        foundations={catalog.foundations}
        rightNow={catalog.rightNow}
        themes={catalog.themes}
        completedCount={completedFoundationCount}
        onOpenApp={() => pushRoute('#app/today')}
        onStartSession={handleOpenSessionFromWebsite}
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

  if (route.screen === 'player') {
    const activeSession = route.session;
    return (
      <PlayerScreen
        key={activeSession.id}
        session={activeSession}
        totalFoundationDays={catalog.foundations.length}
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
        onCompleteSession={handleCompleteSession}
        onSaveReflection={handleSaveReflection}
        onSaveCheckIn={handleSaveCheckIn}
      />
    );
  }

  return (
    <TodayScreen
      courseTitle={catalog.courseTitle}
      foundations={catalog.foundations}
      nextSession={nextFoundationSession}
      progress={progress}
      onStartSession={handleOpenFoundation}
      onOpenRightNow={() => pushRoute('#app/right-now')}
      onOpenWebsite={() => navigateBackTo('')}
      onClearData={handleClearData}
    />
  );
}
