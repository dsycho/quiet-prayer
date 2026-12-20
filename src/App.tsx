import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import sessionsJson from './data/sessions.json';
import { PlayerScreen, type BreathPhraseOption } from './components/PlayerScreen';
import { MomentScreen } from './components/MomentScreen';
import { RightNowScreen } from './components/RightNowScreen';
import { TodayScreen } from './components/TodayScreen';
import { INITIAL_WEBSITE_HOME_UI, WebsiteHome, type WebsiteHomeUi } from './components/WebsiteHome';
import { buildDailySession, getAppDate, getDailyDay } from './lib/dailyVerse';
import {
  LEGACY_THEME_SESSIONS,
  buildMomentSession,
  findMomentGroup,
  findMomentTheme,
  findMomentVerse,
  momentHash,
} from './lib/moments';
import { getNextSession } from './lib/progression';
import { captureFocus, focusMainHeading, restoreFocus, type SavedFocus } from './lib/routeFocus';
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
  MomentTheme,
  MomentVerse,
  PrayerProgress,
  PrayerSession,
  PrayerTrack,
  ScreenId,
  SessionsCatalog,
} from './types/prayer';

const catalog = sessionsJson as SessionsCatalog;
const allTrackSessions: PrayerSession[] = catalog.tracks.flatMap((t) => t.sessions);
const allSessions: PrayerSession[] = [...allTrackSessions, ...catalog.rightNow];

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
  | { view: 'app'; screen: 'moment'; theme: MomentTheme }
  | { view: 'app'; screen: 'moment-verse'; theme: MomentTheme; verse: MomentVerse }
  | { view: 'app'; screen: 'player'; session: PrayerSession };

interface RouteHistoryState {
  from?: string;
  /** On a homepage entry: how far down the page was when it opened an app screen. */
  scrollY?: number;
  /** The control used to leave this entry, so Back can return focus to it. */
  focus?: SavedFocus;
}

const SITE_NAME = 'Quiet Prayer';

/** The browser tab title for each screen, so the tab and screen readers say where you are. */
function titleFor(route: AppRoute): string {
  if (route.view === 'website') return SITE_NAME;
  switch (route.screen) {
    case 'today':
      return `Today · ${SITE_NAME}`;
    case 'right-now':
      return `Right now · ${SITE_NAME}`;
    case 'daily':
      return `Today's verse · ${SITE_NAME}`;
    case 'moment':
      return `${route.theme.title} · ${SITE_NAME}`;
    case 'moment-verse':
      return `${route.verse.reference} · ${route.theme.title} · ${SITE_NAME}`;
    case 'player':
      return `${route.session.title} · ${SITE_NAME}`;
  }
}

interface BackTarget {
  hash: string;
  label: string;
}

const TODAY_BACK: BackTarget = { hash: '#app/today', label: 'Today' };
const RIGHT_NOW_BACK: BackTarget = { hash: '#app/right-now', label: 'Right Now' };

/** True for an app route ('#app' or '#app/...'), matching parseHashRoute. Note '#approach' is not one. */
function isAppHash(hash: string): boolean {
  return hash === '#app' || hash.startsWith('#app/');
}

/** True for a history entry on the website homepage ('' or one of its anchors such as #themes). */
function isSiteHash(hash: string | null): hash is string {
  return hash !== null && !isAppHash(hash);
}

/** Back to the exact homepage entry the screen was opened from, so the browser keeps its place. */
function homeBack(from: string): BackTarget {
  return { hash: from, label: 'Home' };
}

/** Whether this browser can speak the guide aloud (some in-app browsers cannot). */
const CAN_SPEAK = typeof window !== 'undefined' && 'speechSynthesis' in window;

/** The hash the current history entry was opened from, if the app opened it. */
function readRouteFrom(): string | null {
  if (typeof window === 'undefined') return null;
  const state = window.history.state as RouteHistoryState | null;
  return state && typeof state.from === 'string' ? normalizeHash(state.from) : null;
}

/**
 * Where the Player's back button goes, which follows from how the session was opened:
 * a theme verse goes back to its theme, anything opened from the homepage goes Home,
 * a reset goes to Right Now, and everything else goes to Today.
 */
function backTargetFor(route: AppRoute, from: string | null): BackTarget {
  if (route.view === 'app' && route.screen === 'moment-verse') {
    return { hash: momentHash(route.theme.id), label: route.theme.title };
  }
  if (isSiteHash(from)) return homeBack(from);
  if (route.view === 'app' && route.screen === 'player' && route.session.category === 'right-now') {
    return RIGHT_NOW_BACK;
  }
  return TODAY_BACK;
}

/** The 3-minute resets start sound at once; this says what they will play, or null if nothing. */
function describeResetSound(voiceGuideEnabled: boolean, ambientVolume: number): string | null {
  const voice = voiceGuideEnabled && CAN_SPEAK;
  const music = ambientVolume > 0;
  if (voice && music) return 'with soft music and a gentle voice';
  if (voice) return 'with a gentle voice';
  if (music) return 'with soft music';
  return null;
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
  if (hash.startsWith('app/moment/')) {
    const [themeId, slug] = hash.slice('app/moment/'.length).split('/').map(decodeURIComponent);
    const theme = findMomentTheme(themeId);
    if (!theme) return { view: 'app', screen: 'right-now' };
    const verse = slug ? findMomentVerse(theme, slug) : undefined;
    return verse
      ? { view: 'app', screen: 'moment-verse', theme, verse }
      : { view: 'app', screen: 'moment', theme };
  }
  if (hash.startsWith('app/player/')) {
    const sessionId = decodeURIComponent(hash.slice('app/player/'.length));
    const found = findSessionById(sessionId);
    if (found) {
      return { view: 'app', screen: 'player', session: found };
    }
    // The eight earlier single-verse themes now live in Scripture for every moment.
    const legacy = LEGACY_THEME_SESSIONS[sessionId];
    const theme = legacy && findMomentTheme(legacy.themeId);
    const verse = theme && theme.verses.find((v) => v.reference === legacy.reference);
    if (theme && verse) {
      return { view: 'app', screen: 'moment-verse', theme, verse };
    }
  }
  return { view: 'app', screen: 'today' };
}

/** The address a route is shown at (old theme links are rewritten to their new one). */
function canonicalHash(route: AppRoute): string | null {
  if (route.view !== 'app') return null;
  if (route.screen === 'moment-verse') return momentHash(route.theme.id, route.verse);
  if (route.screen === 'moment') return momentHash(route.theme.id);
  return null;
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
  return preferredDurationMin;
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window === 'undefined' ? { view: 'website' } : parseHashRoute(window.location.hash)
  );
  const [routeFrom, setRouteFrom] = useState<string | null>(() => readRouteFrom());
  const pendingWebsiteScrollRef = useRef<number | null>(null);
  // Set when the screen changes: where focus should go once the new screen has rendered.
  const pendingFocusRef = useRef<{ saved?: SavedFocus } | null>(null);
  const routeViewRef = useRef<AppRoute['view']>(route.view);
  // Which homepage sections are open; kept here so Back returns to the page as it was.
  const [homeUi, setHomeUi] = useState<WebsiteHomeUi>(INITIAL_WEBSITE_HOME_UI);
  // Resets always start with the hold-free pattern; a pattern chosen during a reset applies to it.
  const [resetBreathingPattern, setResetBreathingPattern] = useState<BreathingPatternId>('gentle');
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

    const canonical = canonicalHash(nextRoute);
    if (canonical && canonical !== window.location.hash) {
      window.history.replaceState(window.history.state, '', canonical);
    }

    if (nextRoute.view === 'app' && nextRoute.screen === 'player') {
      const s = nextRoute.session;
      setPlayerDuration((prev) => resolveDefaultDuration(s, prev));
    }

    const previousView = routeViewRef.current;
    routeViewRef.current = nextRoute.view;
    if (!(previousView === 'website' && nextRoute.view === 'website')) {
      // A new screen: going back returns focus to the control used to leave; otherwise the heading.
      // (Moves between homepage anchors are left to the browser.)
      pendingFocusRef.current = {
        saved: isPopOrHashNav ? (window.history.state as RouteHistoryState | null)?.focus : undefined,
      };
    }
    setRoute(nextRoute);
    setRouteFrom(readRouteFrom());
    if (nextRoute.view === 'app') {
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else if (isPopOrHashNav && previousView === 'app') {
      // Coming back from an app screen: return to where the reader was, once the page has rendered.
      // (Moves between homepage anchors are left to the browser.)
      const saved = (window.history.state as RouteHistoryState | null)?.scrollY;
      pendingWebsiteScrollRef.current = typeof saved === 'number' ? saved : null;
    }
  }, []);

  // Keep the homepage entry's scroll position current, so Back and Forward return to the right place.
  useEffect(() => {
    if (route.view !== 'website') return;
    let timer: number | null = null;
    const save = () => {
      timer = null;
      try {
        const current = (window.history.state as RouteHistoryState | null) ?? {};
        window.history.replaceState({ ...current, scrollY: window.scrollY } satisfies RouteHistoryState, '');
      } catch {
        // Some browsers limit how often history can be updated; the next save will catch up.
      }
    };
    const onScroll = () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(save, 250);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [route.view]);

  useLayoutEffect(() => {
    const y = pendingWebsiteScrollRef.current;
    if (route.view !== 'website' || y === null) return;
    pendingWebsiteScrollRef.current = null;
    window.scrollTo({ top: y, behavior: 'instant' });
  }, [route]);

  useEffect(() => {
    document.title = titleFor(route);
  }, [route]);

  // After a screen change, move focus so keyboard and screen-reader users know where they are.
  useEffect(() => {
    const pending = pendingFocusRef.current;
    if (!pending) return;
    pendingFocusRef.current = null;
    const restored = restoreFocus(pending.saved);
    if (restored) {
      if (route.view === 'app') restored.scrollIntoView({ block: 'center', behavior: 'instant' });
      return;
    }
    focusMainHeading();
  }, [route]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.location.hash === '#app' || window.location.hash === '#app/') {
      window.history.replaceState(window.history.state, '', '#app/today');
      return;
    }
    const canonical = canonicalHash(parseHashRoute(window.location.hash));
    if (canonical && canonical !== window.location.hash) {
      window.history.replaceState(window.history.state, '', canonical);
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
      // Remember the control used to leave (and, on the homepage, the scroll position)
      // so Back returns to the same place.
      const current = (window.history.state as RouteHistoryState | null) ?? {};
      const leaving: RouteHistoryState = { ...current, focus: captureFocus() };
      if (!isAppHash(from)) leaving.scrollY = window.scrollY;
      window.history.replaceState(leaving, '');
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

  const momentSession = useMemo(
    () =>
      route.view === 'app' && route.screen === 'moment-verse'
        ? buildMomentSession(route.theme, route.verse, progress.dailyMode)
        : null,
    [route, progress.dailyMode]
  );

  const handleSelectTrack = useCallback((trackId: string) => {
    setProgress((prev) => updatePreferences(prev, { activeTrackId: trackId }));
  }, []);

  const handleOpenTrackSession = useCallback(
    (session: PrayerSession) => {
      if (session.trackId && session.trackId !== progress.activeTrackId) {
        setProgress((prev) => updatePreferences(prev, { activeTrackId: session.trackId! }));
      }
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
      setPrestartState({ prestarted: true, spokenCueIndex });
      setResetBreathingPattern('gentle');
      setPlayerDuration(3);
      pushRoute(getHashForScreen('player', session.id));
    },
    [progress.ambientVolume, progress.voiceGuideEnabled, pushRoute]
  );

  const handleOpenMoment = useCallback(
    (themeId: string) => {
      pushRoute(momentHash(themeId));
    },
    [pushRoute]
  );

  const handleBeginMomentVerse = useCallback(
    (theme: MomentTheme, verse: MomentVerse) => {
      setPrestartState({ prestarted: false, spokenCueIndex: null });
      setPlayerDuration(progress.preferredDurationMin);
      pushRoute(momentHash(theme.id, verse));
    },
    [progress.preferredDurationMin, pushRoute]
  );

  const handleOpenSessionFromWebsite = useCallback(
    (session: PrayerSession) => {
      if (session.category === 'right-now') {
        handleOpenUrgentReset(session);
      } else {
        handleOpenTrackSession(session);
      }
    },
    [handleOpenTrackSession, handleOpenUrgentReset]
  );

  const handleOpenTrackFromWebsite = useCallback(
    (track: PrayerTrack) => {
      handleSelectTrack(track.id);
      handleOpenTrackSession(getNextSession(track, progress.completedSessionIds));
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
      setResetBreathingPattern(breathingPattern);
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
        ui={homeUi}
        onChangeUi={setHomeUi}
        tracks={catalog.tracks}
        rightNow={catalog.rightNow}
        completedSessionIds={progress.completedSessionIds}
        dailyDay={dailyDay}
        dailyMode={progress.dailyMode}
        durationMin={progress.preferredDurationMin}
        prayedDailyToday={progress.completedSessionIds.includes(dailySession.id)}
        resetSound={describeResetSound(progress.voiceGuideEnabled, progress.ambientVolume)}
        onOpenApp={() => pushRoute('#app/today')}
        onChangeDailyMode={handleChangeDailyMode}
        onBeginDaily={handleOpenDaily}
        onStartSession={handleOpenSessionFromWebsite}
        onOpenTrack={handleOpenTrackFromWebsite}
        onOpenMoment={handleOpenMoment}
      />
    );
  }

  if (route.screen === 'right-now') {
    return (
      <RightNowScreen
        resets={catalog.rightNow}
        completedSessionIds={progress.completedSessionIds}
        resetSound={describeResetSound(progress.voiceGuideEnabled, progress.ambientVolume)}
        onSelectUrgentReset={handleOpenUrgentReset}
        onOpenMoment={handleOpenMoment}
        onBackToToday={() => navigateBackTo('#app/today')}
      />
    );
  }

  if (route.screen === 'moment') {
    const { theme } = route;
    const momentBack = isSiteHash(routeFrom) ? homeBack(routeFrom) : RIGHT_NOW_BACK;
    return (
      <MomentScreen
        theme={theme}
        groupTitle={findMomentGroup(theme.id)?.title ?? 'Scripture for every moment'}
        mode={progress.dailyMode}
        durationMin={progress.preferredDurationMin}
        completedSessionIds={progress.completedSessionIds}
        onChangeMode={handleChangeDailyMode}
        onBegin={(verse) => handleBeginMomentVerse(theme, verse)}
        backLabel={momentBack.label}
        onBack={() => navigateBackTo(momentBack.hash)}
      />
    );
  }

  if (route.screen === 'player' || route.screen === 'daily' || route.screen === 'moment-verse') {
    const activeSession =
      route.screen === 'daily'
        ? dailySession
        : route.screen === 'moment-verse'
          ? momentSession!
          : route.session;
    const back = backTargetFor(route, routeFrom);
    const sessionTrack = findTrackById(activeSession.trackId);
    return (
      <PlayerScreen
        key={activeSession.id}
        session={activeSession}
        trackShortTitle={sessionTrack?.shortTitle}
        breathPhraseChoices={breathPhraseChoices}
        chosenBreathPhraseId={progress.chosenBreathPhraseId}
        initialDurationMin={playerDuration}
        prestartedInGesture={prestartState.prestarted}
        prestartedSpokenCueIndex={prestartState.spokenCueIndex}
        ambientVolume={progress.ambientVolume}
        openEyesMode={progress.openEyesMode}
        voiceGuideEnabled={progress.voiceGuideEnabled}
        breathingPattern={
          activeSession.category === 'right-now' ? resetBreathingPattern : progress.breathingPattern
        }
        savedReflection={progress.reflections[activeSession.id]?.note ?? ''}
        savedCheckIn={progress.checkIns[activeSession.id]}
        backLabel={back.label}
        onBack={() => {
          setPrestartState({ prestarted: false, spokenCueIndex: null });
          navigateBackTo(back.hash);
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
      progress={progress}
      dailyDay={dailyDay}
      prayedDailyToday={progress.completedSessionIds.includes(dailySession.id)}
      onStartSession={handleOpenTrackSession}
      onOpenRightNow={() => pushRoute('#app/right-now')}
      onOpenWebsite={() => navigateBackTo(isSiteHash(routeFrom) ? routeFrom : '')}
      onClearData={handleClearData}
      onChangeDailyMode={handleChangeDailyMode}
      onBeginDaily={handleOpenDaily}
      onKeepDaily={handleKeepDaily}
      onReleaseDaily={handleReleaseDaily}
    />
  );
}
