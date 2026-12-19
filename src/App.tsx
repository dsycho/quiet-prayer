import { useCallback, useEffect, useMemo, useState } from 'react';
import sessionsJson from './data/sessions.json';
import { PlayerScreen } from './components/PlayerScreen';
import { RightNowScreen } from './components/RightNowScreen';
import { TodayScreen } from './components/TodayScreen';
import { WebsiteHome } from './components/WebsiteHome';
import {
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

type RootView = 'website' | 'app';

function getInitialRootView(): RootView {
  if (typeof window === 'undefined') return 'website';
  return window.location.hash.startsWith('#app') ? 'app' : 'website';
}

export default function App() {
  const [rootView, setRootView] = useState<RootView>(getInitialRootView);
  const [screen, setScreen] = useState<ScreenId>('today');
  const [returnScreen, setReturnScreen] = useState<'today' | 'right-now'>('today');
  const [activeSession, setActiveSession] = useState<PrayerSession>(catalog.foundations[0]);
  const [playerDuration, setPlayerDuration] = useState<DurationMinutes>(5);
  const [progress, setProgress] = useState<PrayerProgress>(() => loadProgress());

  // Keep browser Back/Forward aligned cleanly with #app vs website home
  useEffect(() => {
    const onHashChange = () => {
      setRootView(window.location.hash.startsWith('#app') ? 'app' : 'website');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateToApp = useCallback(() => {
    if (typeof window !== 'undefined' && !window.location.hash.startsWith('#app')) {
      window.location.hash = 'app';
    }
    setRootView('app');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const navigateToWebsite = useCallback(() => {
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#app')) {
      window.location.hash = '';
    }
    setRootView('website');
    window.scrollTo({ top: 0, behavior: 'instant' });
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
      setActiveSession(session);
      setReturnScreen('today');
      setPlayerDuration(progress.preferredDurationMin);
      setScreen('player');
      navigateToApp();
    },
    [progress.preferredDurationMin, navigateToApp]
  );

  const handleOpenRightNowOrTheme = useCallback(
    (session: PrayerSession) => {
      setActiveSession(session);
      setReturnScreen('right-now');
      setPlayerDuration(session.defaultDurationMin);
      setScreen('player');
      navigateToApp();
    },
    [navigateToApp]
  );

  const handleOpenSessionFromWebsite = useCallback(
    (session: PrayerSession) => {
      if (session.category === 'foundation') {
        handleOpenFoundation(session);
      } else {
        handleOpenRightNowOrTheme(session);
      }
    },
    [handleOpenFoundation, handleOpenRightNowOrTheme]
  );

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

  if (rootView === 'website') {
    return (
      <WebsiteHome
        courseTitle={catalog.courseTitle}
        foundations={catalog.foundations}
        rightNow={catalog.rightNow}
        themes={catalog.themes}
        completedCount={completedFoundationCount}
        onOpenApp={() => {
          setScreen('today');
          navigateToApp();
        }}
        onStartSession={handleOpenSessionFromWebsite}
      />
    );
  }

  if (screen === 'right-now') {
    return (
      <RightNowScreen
        resets={catalog.rightNow}
        themes={catalog.themes}
        completedSessionIds={progress.completedSessionIds}
        onSelectSession={handleOpenRightNowOrTheme}
        onBackToToday={() => setScreen('today')}
      />
    );
  }

  if (screen === 'player') {
    return (
      <PlayerScreen
        key={activeSession.id}
        session={activeSession}
        totalFoundationDays={catalog.foundations.length}
        initialDurationMin={playerDuration}
        ambientVolume={progress.ambientVolume}
        openEyesMode={progress.openEyesMode}
        voiceGuideEnabled={progress.voiceGuideEnabled}
        breathingPattern={progress.breathingPattern}
        savedReflection={progress.reflections[activeSession.id]?.note ?? ''}
        savedCheckIn={progress.checkIns[activeSession.id]}
        backLabel={returnScreen === 'right-now' ? 'Right Now' : 'Today'}
        onBack={() => setScreen(returnScreen)}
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
      onOpenRightNow={() => setScreen('right-now')}
      onOpenWebsite={navigateToWebsite}
    />
  );
}
