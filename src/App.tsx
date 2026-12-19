import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import sessionsJson from './data/sessions.json';
import { PlayerScreen } from './components/PlayerScreen';
import { RightNowScreen } from './components/RightNowScreen';
import { TodayScreen } from './components/TodayScreen';
import { WebsiteHome } from './components/WebsiteHome';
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

function parseHashRoute(rawHash: string): AppRoute {
  const hash = rawHash.replace(/^#/, '');
  if (!hash || (!hash.startsWith('app') && hash !== 'app')) {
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
  const [autoStartPlayer, setAutoStartPlayer] = useState(false);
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

  // Track in-app hash history so tapping the header Back button pops cleanly
  // without creating duplicate history loops for the phone's hardware Back button.
  const historyStackRef = useRef<string[]>([]);

  // Normalize bare #app into #app/today in-place so Back works predictably
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.location.hash === '#app' || window.location.hash === '#app/') {
      window.history.replaceState(null, '', '#app/today');
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const nextHash = window.location.hash;
      const nextRoute = parseHashRoute(nextHash);

      // Sync our lightweight stack if user navigated via browser/phone Back
      const stack = historyStackRef.current;
      if (stack.length > 0 && stack[stack.length - 1] === nextHash) {
        stack.pop();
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
    };

    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const pushHash = useCallback((targetHash: string) => {
    if (typeof window === 'undefined') return;
    const currentHash = window.location.hash;
    if (currentHash === targetHash) return;
    historyStackRef.current.push(currentHash);
    window.location.hash = targetHash;
  }, []);

  const navigateBackTo = useCallback((fallbackHash: string) => {
    if (typeof window === 'undefined') return;
    const stack = historyStackRef.current;
    if (stack.length > 0 && stack[stack.length - 1] === fallbackHash) {
      window.history.back();
      return;
    }
    window.location.hash = fallbackHash;
  }, []);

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
      setAutoStartPlayer(false);
      setPlayerDuration(progress.preferredDurationMin);
      pushHash(getHashForScreen('player', session.id));
    },
    [progress.preferredDurationMin, pushHash]
  );

  const handleOpenUrgentReset = useCallback(
    (session: PrayerSession) => {
      setReturnScreen('right-now');
      setAutoStartPlayer(true);
      setPlayerDuration(3);
      pushHash(getHashForScreen('player', session.id));
    },
    [pushHash]
  );

  const handleOpenSeasonTheme = useCallback(
    (session: PrayerSession) => {
      setReturnScreen('right-now');
      setAutoStartPlayer(false);
      setPlayerDuration(session.defaultDurationMin);
      pushHash(getHashForScreen('player', session.id));
    },
    [pushHash]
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
        onOpenApp={() => pushHash('#app/today')}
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
        autoStart={autoStartPlayer}
        ambientVolume={progress.ambientVolume}
        openEyesMode={progress.openEyesMode}
        voiceGuideEnabled={progress.voiceGuideEnabled}
        breathingPattern={progress.breathingPattern}
        savedReflection={progress.reflections[activeSession.id]?.note ?? ''}
        savedCheckIn={progress.checkIns[activeSession.id]}
        backLabel={returnScreen === 'right-now' ? 'Right Now' : 'Today'}
        onBack={() => {
          setAutoStartPlayer(false);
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
      onOpenRightNow={() => pushHash('#app/right-now')}
      onOpenWebsite={() => navigateBackTo('')}
      onClearData={handleClearData}
    />
  );
}
