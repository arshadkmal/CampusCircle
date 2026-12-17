/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { MobileNav } from './components/MobileNav';
import {
  CreateSessionFormPayload,
  ScheduleSessionModal,
} from './components/ScheduleSessionModal';
import { SessionDetailModal } from './components/SessionDetailModal';
import { Sidebar } from './components/Sidebar';
import { ErrorState, LoadingState } from './components/StateViews';
import { StudentDetailModal } from './components/StudentDetailModal';
import { ToastContainer } from './components/ToastContainer';
import { TopHeader } from './components/TopHeader';
import { AuthProvider, useAuth } from './context/AuthContext';
import { INITIAL_STATE } from './data/initialData';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage, RegisterPayload } from './pages/RegisterPage';
import {
  adaptApiCircle,
  adaptApiFeedback,
  adaptApiProfile,
  adaptApiProgressTrack,
  adaptApiSession,
  adaptApiSkill,
  adaptDiscoveredAndMatchedPeers,
  deriveLiveActivitiesAndNotifications,
  formatRelativeDate,
  normalizeAvailabilitySlots,
} from './services/adapters';
import { ApiError } from './services/api';
import {
  ApiConnectionRecord,
  ApiDiscoveredStudent,
  ApiFeedbackEntry,
  ApiMatchedStudentEntry,
  ApiProgressSummary,
  ApiSession,
  ApiSkill,
  ApiSkillCircle,
  ApiStudentProfile,
} from './services/apiTypes';
import { authService } from './services/authService';
import { circleService } from './services/circleService';
import { connectionService } from './services/connectionService';
import { discoveryService } from './services/discoveryService';
import { feedbackService } from './services/feedbackService';
import { matchingService } from './services/matchingService';
import { profileService } from './services/profileService';
import { progressService } from './services/progressService';
import { sessionService } from './services/sessionService';
import { skillService } from './services/skillService';
import {
  AppRoute,
  AppSettings,
  AppState,
  CourseName,
  LearningSession,
  NavTab,
  NotificationItem,
  SkillCircle,
  SkillItem,
  SkillTrack,
  ToastMessage,
  UserProfile,
} from './types';
import {
  calculateAverageRating,
  calculateTrackPercent,
  computeCircleAfterMembershipToggle,
} from './utils/campusLogic';
import {
  buildInitialRegistrationSkills,
  PendingInitialSkill,
  resolveWorkspaceSettledModules,
  retryPendingInitialSkills,
  WORKSPACE_MODULE_LABELS,
  WorkspaceModuleKey,
} from './utils/workspaceResilience';
import { CircleDetailsView } from './views/CircleDetailsView';
import { ConnectionsView } from './views/ConnectionsView';
import { DashboardView } from './views/DashboardView';
import { DiscoverStudentsView } from './views/DiscoverStudentsView';
import { FeedbackSubmissionPayload, FeedbackView } from './views/FeedbackView';
import { MySkillsView } from './views/MySkillsView';
import { ProfileView } from './views/ProfileView';
import { ProgressView } from './views/ProgressView';
import { SettingsView } from './views/SettingsView';
import { SessionsView } from './views/SessionsView';
import { SkillCirclesView } from './views/SkillCirclesView';

const UI_PREFS_KEY = 'campuscircle_ui_prefs_v1';

const DEFAULT_SETTINGS: AppSettings = {
  darkMode: false,
  sessionReminders: true,
  matchAlerts: true,
  emailDigest: true,
  publicDirectory: true,
};

function loadUiPrefs(): AppSettings {
  try {
    const raw = window.localStorage.getItem(UI_PREFS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      darkMode: Boolean(parsed.darkMode),
      sessionReminders: parsed.sessionReminders ?? true,
      matchAlerts: parsed.matchAlerts ?? true,
      emailDigest: parsed.emailDigest ?? true,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function createEmptyLiveState(settings: AppSettings): AppState {
  return {
    profile: {
      id: '',
      name: '',
      avatarUrl: '',
      shortRole: '',
      major: 'BCA',
      year: '1st Year',
      university: 'Microtek College',
      bio: '',
      email: '',
      preferredMode: 'In-person & Hybrid',
      publicDirectory: true,
      availability: normalizeAvailabilitySlots([]),
    },
    teachSkills: [],
    learnSkills: [],
    peers: [],
    circles: [],
    sessions: [],
    skillTracks: [],
    activities: [],
    feedbackEntries: [],
    notifications: [],
    sessionsCompletedCount: 0,
    learningHoursCount: 0,
    avgPeerRating: 0,
    settings,
  };
}

function getInitialRoute(): AppRoute {
  const hash = window.location.hash.replace(/^#\/?/, '');
  if (hash === 'login') return 'login';
  if (hash === 'register') return 'register';
  if (
    [
      'dashboard',
      'discover',
      'skills',
      'connections',
      'circles',
      'sessions',
      'progress',
      'feedback',
      'profile',
      'settings',
    ].includes(hash)
  ) {
    return 'app';
  }
  return 'landing';
}

function getInitialTab(): NavTab {
  const hash = window.location.hash.replace(/^#\/?/, '') as NavTab;
  const validTabs: NavTab[] = [
    'dashboard',
    'discover',
    'skills',
    'connections',
    'circles',
    'sessions',
    'progress',
    'feedback',
    'profile',
    'settings',
  ];
  return validTabs.includes(hash) ? hash : 'dashboard';
}

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

interface WorkspaceProps {
  onBindSessionExpired: (cb: () => void) => void;
}

function CampusCircleWorkspace({ onBindSessionExpired }: WorkspaceProps) {
  const {
    mode,
    user,
    isAuthenticated,
    authLoading,
    login,
    register,
    logout,
    updateAuthUser,
    enterDemoMode,
    exitDemoMode,
  } = useAuth();

  const [uiPrefs, setUiPrefs] = useState<AppSettings>(() => loadUiPrefs());
  const [state, setState] = useState<AppState>(() => createEmptyLiveState(loadUiPrefs()));
  const [route, setRoute] = useState<AppRoute>(() => getInitialRoute());
  const [activeTab, setActiveTab] = useState<NavTab>(() => getInitialTab());
  const [selectedCircleId, setSelectedCircleId] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const [globalSearch, setGlobalSearch] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [scheduleDefaultPartner, setScheduleDefaultPartner] = useState<string | undefined>(undefined);
  const [preselectedFeedbackSessionId, setPreselectedFeedbackSessionId] = useState<string | undefined>(
    undefined,
  );
  const [simulateError, setSimulateError] = useState(false);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<{ title: string; message: string } | null>(
    null,
  );
  const [moduleErrors, setModuleErrors] = useState<Partial<Record<WorkspaceModuleKey, string>>>({});
  const [retryingModules, setRetryingModules] = useState<
    Partial<Record<WorkspaceModuleKey, boolean>>
  >({});
  const [pendingInitialSkills, setPendingInitialSkills] = useState<PendingInitialSkill[]>([]);
  const [retryingInitialSkills, setRetryingInitialSkills] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const liveCacheRef = useRef<{
    profile: ApiStudentProfile | null;
    skills: ApiSkill[];
    students: ApiDiscoveredStudent[];
    matches: ApiMatchedStudentEntry[];
    connections: ApiConnectionRecord[];
    circles: ApiSkillCircle[];
    sessions: ApiSession[];
    progress: ApiProgressSummary | null;
    feedback: { received: ApiFeedbackEntry[]; given: ApiFeedbackEntry[] };
  }>({
    profile: null,
    skills: [],
    students: [],
    matches: [],
    connections: [],
    circles: [],
    sessions: [],
    progress: null,
    feedback: { received: [], given: [] },
  });

  const isDemoMode = mode === 'demo';

  // Persist lightweight UI theme/preferences only (never auth tokens or live DB data)
  useEffect(() => {
    try {
      window.localStorage.setItem(
        UI_PREFS_KEY,
        JSON.stringify({
          darkMode: uiPrefs.darkMode,
          sessionReminders: uiPrefs.sessionReminders,
          matchAlerts: uiPrefs.matchAlerts,
          emailDigest: uiPrefs.emailDigest,
        }),
      );
    } catch {
      // Ignore storage errors in private browsing
    }
  }, [uiPrefs]);

  // Sync dark mode on documentElement
  useEffect(() => {
    const root = document.documentElement;
    if (uiPrefs.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [uiPrefs.darkMode]);

  // Sync URL hash for clean navigation
  useEffect(() => {
    const nextHash = route === 'app' ? `#/${activeTab}` : route === 'landing' ? '#/' : `#/${route}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  }, [route, activeTab]);

  const pushToast = useCallback(
    (variant: ToastMessage['variant'], title: string, description?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-1), { id, variant, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const navigateTab = useCallback((tab: NavTab) => {
    setActiveTab(tab);
    setSelectedCircleId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Bind global 401 session-expired handler
  useEffect(() => {
    onBindSessionExpired(() => {
      liveCacheRef.current = {
        profile: null,
        skills: [],
        students: [],
        matches: [],
        connections: [],
        circles: [],
        sessions: [],
        progress: null,
        feedback: { received: [], given: [] },
      };
      setModuleErrors({});
      setPendingInitialSkills([]);
      setState(createEmptyLiveState(uiPrefs));
      setRoute('login');
      pushToast('warning', 'Session expired', 'Please sign in again to continue.');
    });
  }, [onBindSessionExpired, pushToast, uiPrefs]);

  const rebuildLiveStateFromCache = useCallback(
    (fallbackProfile?: ApiStudentProfile) => {
      const cache = liveCacheRef.current;
      const apiProfile = cache.profile || fallbackProfile;
      if (!apiProfile) return;

      const adaptedProfile = adaptApiProfile(apiProfile);
      const teachSkills = cache.skills.filter((s) => s.type === 'teach').map(adaptApiSkill);
      const learnSkills = cache.skills.filter((s) => s.type === 'learn').map(adaptApiSkill);

      const peers = adaptDiscoveredAndMatchedPeers(
        cache.students,
        cache.matches,
        cache.connections,
        apiProfile.id,
      );

      const circles = cache.circles.map((c) => adaptApiCircle(c, apiProfile.id));

      const receivedEntries = cache.feedback.received.map((f) => adaptApiFeedback(f, 'received'));
      const givenEntries = cache.feedback.given.map((f) => adaptApiFeedback(f, 'given'));
      const feedbackEntries = [...receivedEntries, ...givenEntries];
      const givenSessionIds = new Set(
        givenEntries.map((g) => g.sessionId).filter((id): id is string => Boolean(id)),
      );

      const sessions = cache.sessions.map((s) =>
        adaptApiSession(s, apiProfile.id, givenSessionIds),
      );

      const skillTracks = (cache.progress?.tracks ?? []).map(adaptApiProgressTrack);

      const { activities, notifications } = deriveLiveActivitiesAndNotifications({
        connections: cache.connections,
        circles,
        sessions,
        feedbackEntries,
        currentUserId: apiProfile.id,
      });

      setState({
        profile: adaptedProfile,
        teachSkills,
        learnSkills,
        peers,
        circles,
        sessions,
        skillTracks,
        activities,
        feedbackEntries,
        notifications,
        sessionsCompletedCount:
          cache.progress?.metrics.sessionsCompleted ?? apiProfile.sessionsCompleted ?? 0,
        learningHoursCount: cache.progress?.metrics.totalLearningHours ?? 0,
        avgPeerRating: cache.progress?.metrics.averagePeerRating ?? apiProfile.averageRating ?? 0,
        settings: {
          ...uiPrefs,
          publicDirectory: adaptedProfile.publicDirectory ?? true,
        },
      });
    },
    [uiPrefs],
  );

  // Load real MongoDB workspace data with fault isolation across non-critical modules
  const loadLiveWorkspace = useCallback(
    async (activeUser: ApiStudentProfile, showSpinner = false) => {
      if (showSpinner) setWorkspaceLoading(true);
      setWorkspaceError(null);
      try {
        // 1. Critical auth/profile resource must load first
        const profileRes = await profileService.getMe();
        const apiProfile = profileRes.profile || activeUser;
        liveCacheRef.current.profile = apiProfile;

        // 2. Non-critical modules load independently so partial failures never block the dashboard
        const [
          skillsSettled,
          studentsSettled,
          matchesSettled,
          connectionsSettled,
          circlesSettled,
          sessionsSettled,
          progressSettled,
          feedbackSettled,
        ] = await Promise.allSettled([
          skillService.list(),
          discoveryService.list({ limit: 50 }),
          matchingService.getRecommendations({ limit: 30 }),
          connectionService.list(),
          circleService.list(),
          sessionService.list(),
          progressService.getSummary(),
          feedbackService.list(),
        ]);

        const resolved = resolveWorkspaceSettledModules(
          {
            skills: skillsSettled,
            students: studentsSettled,
            matches: matchesSettled,
            connections: connectionsSettled,
            circles: circlesSettled,
            sessions: sessionsSettled,
            progress: progressSettled,
            feedback: feedbackSettled,
          },
          (err) => err instanceof ApiError && err.status === 401,
          getErrorMessage,
        );

        // If any endpoint returned 401, AuthContext's unauthorized handler redirects to login
        if (resolved.unauthorizedDetected) {
          return;
        }

        if (resolved.values.skills) {
          liveCacheRef.current.skills = resolved.values.skills.skills;
        }
        if (resolved.values.students) {
          liveCacheRef.current.students = resolved.values.students.students;
        }
        if (resolved.values.matches) {
          liveCacheRef.current.matches = resolved.values.matches.recommendations;
        }
        if (resolved.values.connections) {
          liveCacheRef.current.connections = resolved.values.connections.all;
        }
        if (resolved.values.circles) {
          liveCacheRef.current.circles = resolved.values.circles.circles;
        }
        if (resolved.values.sessions) {
          liveCacheRef.current.sessions = resolved.values.sessions.sessions;
        }
        if (resolved.values.progress) {
          liveCacheRef.current.progress = resolved.values.progress;
        }
        if (resolved.values.feedback) {
          liveCacheRef.current.feedback = {
            received: resolved.values.feedback.received,
            given: resolved.values.feedback.given,
          };
        }

        setModuleErrors(resolved.errors);
        rebuildLiveStateFromCache(apiProfile);
      } catch (err) {
        // 401 responses are already handled globally by AuthContext -> Login redirect
        if (err instanceof ApiError && err.status === 401) {
          return;
        }
        const msg = getErrorMessage(
          err,
          'Unable to load your student profile from the CampusCircle API.',
        );
        const title =
          err instanceof ApiError && err.status === 400
            ? 'Invalid API Request Parameters'
            : err instanceof ApiError && err.status === 403
              ? 'Access Denied'
              : 'Unable to connect to CampusCircle API';
        setWorkspaceError({ title, message: msg });
      } finally {
        if (showSpinner) setWorkspaceLoading(false);
      }
    },
    [rebuildLiveStateFromCache],
  );

  // Retry a single failed workspace module without reloading or wiping successful sections
  const retryWorkspaceModule = useCallback(
    async (moduleKey: WorkspaceModuleKey) => {
      if (isDemoMode || !user) return;
      setRetryingModules((prev) => ({ ...prev, [moduleKey]: true }));
      try {
        switch (moduleKey) {
          case 'skills': {
            const res = await skillService.list();
            liveCacheRef.current.skills = res.skills;
            break;
          }
          case 'students': {
            const res = await discoveryService.list({ limit: 50 });
            liveCacheRef.current.students = res.students;
            break;
          }
          case 'matches': {
            const res = await matchingService.getRecommendations({ limit: 30 });
            liveCacheRef.current.matches = res.recommendations;
            break;
          }
          case 'connections': {
            const res = await connectionService.list();
            liveCacheRef.current.connections = res.all;
            break;
          }
          case 'circles': {
            const res = await circleService.list();
            liveCacheRef.current.circles = res.circles;
            break;
          }
          case 'sessions': {
            const res = await sessionService.list();
            liveCacheRef.current.sessions = res.sessions;
            break;
          }
          case 'progress': {
            const res = await progressService.getSummary();
            liveCacheRef.current.progress = res;
            break;
          }
          case 'feedback': {
            const res = await feedbackService.list();
            liveCacheRef.current.feedback = { received: res.received, given: res.given };
            break;
          }
        }

        setModuleErrors((prev) => {
          const next = { ...prev };
          delete next[moduleKey];
          return next;
        });
        rebuildLiveStateFromCache(user);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          return;
        }
        setModuleErrors((prev) => ({
          ...prev,
          [moduleKey]: getErrorMessage(
            err,
            `Could not load ${WORKSPACE_MODULE_LABELS[moduleKey]}.`,
          ),
        }));
      } finally {
        setRetryingModules((prev) => ({ ...prev, [moduleKey]: false }));
      }
    },
    [isDemoMode, user, rebuildLiveStateFromCache],
  );

  const retryAllFailedModules = useCallback(async () => {
    const keys = Object.keys(moduleErrors) as WorkspaceModuleKey[];
    if (keys.length === 0) return;
    await Promise.allSettled(keys.map((key) => retryWorkspaceModule(key)));
  }, [moduleErrors, retryWorkspaceModule]);

  // Hydrate workspace when authenticated user or mode changes
  useEffect(() => {
    if (authLoading) return;

    if (isDemoMode) {
      setWorkspaceError(null);
      setModuleErrors({});
      setPendingInitialSkills([]);
      setWorkspaceLoading(false);
      setState({
        ...INITIAL_STATE,
        settings: { ...INITIAL_STATE.settings, ...uiPrefs },
      });
      return;
    }

    if (user) {
      void loadLiveWorkspace(user, true);
      if (route === 'login' || route === 'register') {
        setRoute('app');
      }
    } else {
      liveCacheRef.current = {
        profile: null,
        skills: [],
        students: [],
        matches: [],
        connections: [],
        circles: [],
        sessions: [],
        progress: null,
        feedback: { received: [], given: [] },
      };
      setModuleErrors({});
      setState(createEmptyLiveState(uiPrefs));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, isDemoMode, user?.id]);

  // Route protection: redirect unauthenticated direct workspace access to Login
  useEffect(() => {
    if (!authLoading && route === 'app' && !isAuthenticated) {
      setRoute('login');
    }
  }, [authLoading, route, isAuthenticated]);

  const refreshLive = useCallback(async () => {
    if (!isDemoMode && user) {
      await loadLiveWorkspace(user, false);
    }
  }, [isDemoMode, user, loadLiveWorkspace]);

  // Auth handlers
  const handleLogin = async (email: string, password: string) => {
    setPendingInitialSkills([]);
    setModuleErrors({});
    const student = await login(email, password);
    setRoute('app');
    setActiveTab('dashboard');
    pushToast('success', 'Signed in', `Welcome back, ${student.name}.`);
  };

  const handleRegister = async (payload: RegisterPayload) => {
    const initialSkills = buildInitialRegistrationSkills(
      payload.initialTeachSkill,
      payload.initialLearnSkill,
    );

    // Account + Profile + validated optional starter skills are created via POST /api/auth/register.
    // Only errors BEFORE account creation reject back to RegisterPage.
    const authResponse = await register({
      name: payload.name,
      email: payload.email,
      password: payload.password,
      college: payload.university,
      course: payload.major,
      academicYear: payload.year,
      initialSkills,
    });

    const failedInitialSkills: PendingInitialSkill[] = (
      authResponse.initialSkillsResult?.failed ?? []
    ).map((item) => ({
      name: item.name,
      category: item.category,
      type: item.type,
      proficiency: item.proficiency,
      description: item.description,
      reason: item.reason,
    }));

    setPendingInitialSkills(failedInitialSkills);
    setRoute('app');
    setActiveTab('dashboard');

    if (failedInitialSkills.length > 0) {
      const failedNames = failedInitialSkills.map((s) => `${s.name} (${s.type})`).join(', ');
      pushToast(
        'warning',
        'Account created — starter skill retry needed',
        `Your account is ready, but these starter skills could not be saved: ${failedNames}.`,
      );
    } else {
      pushToast(
        'success',
        'Student account created',
        `Welcome to CampusCircle, ${authResponse.student.name}!`,
      );
    }

    // Never throw back to RegisterPage after the account was already created
    try {
      await loadLiveWorkspace(authResponse.student, false);
    } catch {
      // Handled internally by loadLiveWorkspace state
    }
  };

  const handleRetryPendingInitialSkills = useCallback(async () => {
    if (isDemoMode || pendingInitialSkills.length === 0 || retryingInitialSkills) return;
    setRetryingInitialSkills(true);
    try {
      const outcome = await retryPendingInitialSkills(
        pendingInitialSkills,
        (skill) => skillService.create(skill),
        (err) =>
          err instanceof ApiError &&
          (err.status === 409 || err.code === 'DUPLICATE_SKILL' || err.code === 'DUPLICATE_RESOURCE'),
        getErrorMessage,
      );

      setPendingInitialSkills(outcome.remaining);

      if (outcome.remaining.length === 0) {
        pushToast(
          'success',
          'Starter skills saved',
          outcome.alreadyExistedCount > 0 && outcome.savedCount === 0
            ? 'Your starter skills were already present in your profile.'
            : 'All pending starter skills are now saved to your profile.',
        );
      } else {
        const stillFailed = outcome.remaining.map((s) => s.name).join(', ');
        pushToast(
          'warning',
          'Some starter skills still need retry',
          `Still unsaved: ${stillFailed}.`,
        );
      }

      if (user) {
        await Promise.allSettled([
          retryWorkspaceModule('skills'),
          retryWorkspaceModule('matches'),
        ]);
      }
    } finally {
      setRetryingInitialSkills(false);
    }
  }, [
    isDemoMode,
    pendingInitialSkills,
    retryingInitialSkills,
    pushToast,
    user,
    retryWorkspaceModule,
  ]);

  const handleDemoSignIn = () => {
    liveCacheRef.current = {
      profile: null,
      skills: [],
      students: [],
      matches: [],
      connections: [],
      circles: [],
      sessions: [],
      progress: null,
      feedback: { received: [], given: [] },
    };
    setModuleErrors({});
    setPendingInitialSkills([]);
    enterDemoMode();
    setSimulateError(false);
    setRoute('app');
    setActiveTab('dashboard');
    pushToast(
      'info',
      'Offline Demo Mode',
      'Viewing sample Microtek College data. Sign in or register for a real account.',
    );
  };

  const handleExitDemoToRoute = (nextRoute: 'login' | 'register') => {
    exitDemoMode();
    setSelectedCircleId(null);
    setSelectedStudentId(null);
    setSelectedSessionId(null);
    setModuleErrors({});
    setPendingInitialSkills([]);
    setState(createEmptyLiveState(uiPrefs));
    setRoute(nextRoute);
  };

  const handleLogout = async () => {
    await logout();
    liveCacheRef.current = {
      profile: null,
      skills: [],
      students: [],
      matches: [],
      connections: [],
      circles: [],
      sessions: [],
      progress: null,
      feedback: { received: [], given: [] },
    };
    setSelectedCircleId(null);
    setSelectedStudentId(null);
    setSelectedSessionId(null);
    setModuleErrors({});
    setPendingInitialSkills([]);
    setState(createEmptyLiveState(uiPrefs));
    setRoute('landing');
    pushToast('info', 'Signed out', 'Returned to the CampusCircle landing page.');
  };

  // Peer / Connection Actions
  const handleSendRequest = async (peerId: string) => {
    const peer = state.peers.find((p) => p.id === peerId);
    if (!peer) return;

    if (isDemoMode) {
      setState((prev) => ({
        ...prev,
        peers: prev.peers.map((p) => (p.id === peerId ? { ...p, connectionStatus: 'sent' } : p)),
        activities: [
          {
            id: `act-${Date.now()}`,
            icon: 'person_add',
            accent: 'primary',
            text: `Sent a skill exchange request to ${peer.name}`,
            timestamp: 'Just now',
          },
          ...prev.activities,
        ],
      }));
      pushToast('success', 'Request sent', `Connection request sent to ${peer.name}.`);
      return;
    }

    try {
      await connectionService.sendRequest(peerId);
      await refreshLive();
      pushToast('success', 'Request sent', `Connection request sent to ${peer.name}.`);
    } catch (err) {
      pushToast('error', 'Request failed', getErrorMessage(err, 'Unable to send connection request.'));
    }
  };

  const handleAcceptRequest = async (peerId: string) => {
    const peer = state.peers.find((p) => p.id === peerId);
    if (!peer) return;

    if (isDemoMode) {
      setState((prev) => ({
        ...prev,
        peers: prev.peers.map((p) =>
          p.id === peerId ? { ...p, connectionStatus: 'connected' } : p,
        ),
        activities: [
          {
            id: `act-${Date.now()}`,
            icon: 'check_circle',
            accent: 'tertiary',
            text: `Connected with ${peer.name} for peer skill exchanges`,
            timestamp: 'Just now',
          },
          ...prev.activities,
        ],
      }));
      pushToast('success', 'Connection accepted', `You and ${peer.name} are now connected.`);
      return;
    }

    if (!peer.connectionId) {
      pushToast('error', 'Missing connection record', 'Refresh and try accepting again.');
      return;
    }
    try {
      await connectionService.respond(peer.connectionId, 'accepted');
      await refreshLive();
      pushToast('success', 'Connection accepted', `You and ${peer.name} are now connected.`);
    } catch (err) {
      pushToast('error', 'Could not accept', getErrorMessage(err, 'Unable to accept connection request.'));
    }
  };

  const handleDeclineRequest = async (peerId: string) => {
    const peer = state.peers.find((p) => p.id === peerId);
    if (!peer) return;

    if (isDemoMode) {
      setState((prev) => ({
        ...prev,
        peers: prev.peers.map((p) => (p.id === peerId ? { ...p, connectionStatus: 'none' } : p)),
      }));
      pushToast('info', 'Request declined', `Declined request from ${peer.name}.`);
      return;
    }

    if (!peer.connectionId) return;
    try {
      await connectionService.respond(peer.connectionId, 'declined');
      await refreshLive();
      pushToast('info', 'Request declined', `Declined request from ${peer.name}.`);
    } catch (err) {
      pushToast('error', 'Could not decline', getErrorMessage(err, 'Unable to decline request.'));
    }
  };

  const handleCancelRequest = async (peerId: string) => {
    const peer = state.peers.find((p) => p.id === peerId);
    if (!peer) return;

    if (isDemoMode) {
      setState((prev) => ({
        ...prev,
        peers: prev.peers.map((p) => (p.id === peerId ? { ...p, connectionStatus: 'none' } : p)),
      }));
      pushToast('info', 'Request cancelled', `Cancelled pending request to ${peer.name}.`);
      return;
    }

    if (!peer.connectionId) return;
    try {
      await connectionService.remove(peer.connectionId);
      await refreshLive();
      pushToast('info', 'Request cancelled', `Cancelled pending request to ${peer.name}.`);
    } catch (err) {
      pushToast('error', 'Could not cancel', getErrorMessage(err, 'Unable to cancel request.'));
    }
  };

  const handleRemoveConnection = async (peerId: string) => {
    const peer = state.peers.find((p) => p.id === peerId);
    if (!peer) return;

    if (isDemoMode) {
      setState((prev) => ({
        ...prev,
        peers: prev.peers.map((p) => (p.id === peerId ? { ...p, connectionStatus: 'none' } : p)),
      }));
      pushToast('info', 'Connection removed', `Removed ${peer.name} from connections.`);
      return;
    }

    if (!peer.connectionId) return;
    try {
      await connectionService.remove(peer.connectionId);
      await refreshLive();
      pushToast('info', 'Connection removed', `Removed ${peer.name} from connections.`);
    } catch (err) {
      pushToast('error', 'Could not remove', getErrorMessage(err, 'Unable to remove connection.'));
    }
  };

  // Skills CRUD
  const handleAddSkill = async (list: 'teach' | 'learn', item: Omit<SkillItem, 'id'>) => {
    if (isDemoMode) {
      const created: SkillItem = { ...item, id: `${list}-${Date.now()}` };
      setState((prev) => ({
        ...prev,
        teachSkills: list === 'teach' ? [created, ...prev.teachSkills] : prev.teachSkills,
        learnSkills: list === 'learn' ? [created, ...prev.learnSkills] : prev.learnSkills,
      }));
      pushToast(
        'success',
        'Skill added',
        `${created.name} (${created.level}) added to ${
          list === 'teach' ? 'Skills I Can Teach' : 'Skills I Want to Learn'
        }.`,
      );
      return;
    }

    await skillService.create({
      name: item.name,
      category: item.category,
      type: list,
      proficiency: item.level,
      description: item.description,
    });
    await refreshLive();
    pushToast(
      'success',
      'Skill saved',
      `${item.name} (${item.level}) added and matching recommendations refreshed.`,
    );
  };

  const handleUpdateSkill = async (list: 'teach' | 'learn', item: SkillItem) => {
    if (isDemoMode) {
      setState((prev) => ({
        ...prev,
        teachSkills:
          list === 'teach'
            ? prev.teachSkills.map((s) => (s.id === item.id ? item : s))
            : prev.teachSkills,
        learnSkills:
          list === 'learn'
            ? prev.learnSkills.map((s) => (s.id === item.id ? item : s))
            : prev.learnSkills,
      }));
      pushToast('success', 'Skill updated', `Saved changes to ${item.name}.`);
      return;
    }

    await skillService.update(item.id, {
      name: item.name,
      category: item.category,
      type: list,
      proficiency: item.level,
      description: item.description,
    });
    await refreshLive();
    pushToast('success', 'Skill updated', `Saved changes to ${item.name}.`);
  };

  const handleDeleteSkill = async (list: 'teach' | 'learn', skillId: string) => {
    const target =
      list === 'teach'
        ? state.teachSkills.find((s) => s.id === skillId)
        : state.learnSkills.find((s) => s.id === skillId);

    if (isDemoMode) {
      setState((prev) => ({
        ...prev,
        teachSkills:
          list === 'teach' ? prev.teachSkills.filter((s) => s.id !== skillId) : prev.teachSkills,
        learnSkills:
          list === 'learn' ? prev.learnSkills.filter((s) => s.id !== skillId) : prev.learnSkills,
      }));
      if (target) pushToast('info', 'Skill removed', `Removed ${target.name} from your profile.`);
      return;
    }

    try {
      await skillService.remove(skillId);
      await refreshLive();
      if (target) pushToast('info', 'Skill removed', `Removed ${target.name} from your profile.`);
    } catch (err) {
      pushToast('error', 'Delete failed', getErrorMessage(err, 'Unable to remove skill.'));
    }
  };

  // Profile Save
  const handleSaveProfile = async (updated: UserProfile) => {
    if (isDemoMode) {
      setState((prev) => ({ ...prev, profile: updated }));
      pushToast('success', 'Profile saved', 'Updated offline demo profile.');
      return;
    }

    const res = await profileService.updateMe({
      name: updated.name,
      college: updated.university,
      course: updated.major as CourseName,
      academicYear: updated.year as '1st Year' | '2nd Year' | '3rd Year',
      bio: updated.bio,
      availability: updated.availability,
      profileImage: updated.avatarUrl,
      preferredMode: updated.preferredMode as
        | 'In-person & Hybrid'
        | 'In-person Only'
        | 'Online Only',
    });
    updateAuthUser(res.profile);
    await refreshLive();
    pushToast('success', 'Profile saved', 'Your academic profile and availability were updated.');
  };

  // Circles Actions
  const handleOpenCircle = (circle: SkillCircle) => {
    setActiveTab('circles');
    setSelectedCircleId(circle.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleJoinCircle = async (circleId: string) => {
    const circle = state.circles.find((c) => c.id === circleId);
    if (!circle) return;

    if (isDemoMode) {
      const updatedCircle = computeCircleAfterMembershipToggle(
        circle,
        state.profile.name,
        state.profile.avatarUrl,
      );
      setState((prev) => ({
        ...prev,
        circles: prev.circles.map((c) => (c.id === circleId ? updatedCircle : c)),
      }));
      pushToast(
        updatedCircle.joined ? 'success' : 'info',
        updatedCircle.joined ? 'Joined Skill Circle' : 'Left Skill Circle',
        updatedCircle.name,
      );
      return;
    }

    try {
      if (circle.joined) {
        await circleService.leave(circleId);
        pushToast('info', 'Left Skill Circle', circle.name);
      } else {
        await circleService.join(circleId);
        pushToast('success', 'Joined Skill Circle', circle.name);
      }
      await refreshLive();
    } catch (err) {
      pushToast(
        'error',
        circle.joined ? 'Could not leave circle' : 'Could not join circle',
        getErrorMessage(err, 'Skill circle membership update failed.'),
      );
    }
  };

  const handleRespondCircleInvitation = async (
    circleId: string,
    decision: 'accept' | 'decline',
  ) => {
    const circle = state.circles.find((c) => c.id === circleId);
    if (isDemoMode) {
      pushToast('info', 'Demo mode', 'Sign in with a real account to manage circle invitations.');
      return;
    }

    try {
      await circleService.respondInvitation(
        circleId,
        decision === 'accept' ? 'accepted' : 'declined',
      );
      await refreshLive();
      pushToast(
        decision === 'accept' ? 'success' : 'info',
        decision === 'accept' ? 'Invitation accepted' : 'Invitation declined',
        circle?.name,
      );
    } catch (err) {
      pushToast(
        'error',
        'Invitation error',
        getErrorMessage(err, 'Unable to respond to invitation.'),
      );
    }
  };

  const handleCompleteCircle = async (circleId: string) => {
    const circle = state.circles.find((c) => c.id === circleId);
    if (isDemoMode) {
      setState((prev) => ({
        ...prev,
        circles: prev.circles.map((c) => (c.id === circleId ? { ...c, status: 'Completed' } : c)),
      }));
      pushToast('success', 'Circle completed', circle?.name);
      return;
    }

    try {
      await circleService.complete(circleId);
      await refreshLive();
      pushToast('success', 'Circle marked completed', circle?.name);
    } catch (err) {
      pushToast('error', 'Update failed', getErrorMessage(err, 'Unable to complete circle.'));
    }
  };

  const handleCreateCircle = async (input: {
    name: string;
    targetSkill: string;
    goal: string;
    description: string;
    maxMembers: number;
    location: string;
    nextMeeting: string;
    focusSkills: string[];
    isPrivate: boolean;
  }) => {
    if (isDemoMode) {
      const newCircle: SkillCircle = {
        id: `circle-${Date.now()}`,
        name: input.name,
        targetSkill: input.targetSkill,
        status: 'Forming',
        goal: input.goal,
        description: input.description,
        minMembers: 3,
        confirmedCount: 1,
        maxMembers: input.maxMembers,
        pendingInvites: 0,
        nextMeeting: input.nextMeeting,
        location: input.location,
        focusSkills: input.focusSkills,
        isPrivate: input.isPrivate,
        isOwner: true,
        memberAvatars: [
          {
            name: state.profile.name,
            avatarUrl: state.profile.avatarUrl,
            role: 'Circle Owner',
          },
        ],
        joined: true,
        notes: [],
      };
      setState((prev) => ({
        ...prev,
        circles: [newCircle, ...prev.circles],
      }));
      setSelectedCircleId(newCircle.id);
      pushToast('success', 'Skill Circle created', `${newCircle.name} is now forming.`);
      return;
    }

    const res = await circleService.create({
      title: input.name,
      targetSkill: input.targetSkill,
      learningGoal: input.goal,
      description: input.description,
      college: state.profile.university || 'Microtek College',
      focusSkills: input.focusSkills,
      location: input.location,
      scheduleSummary: input.nextMeeting,
      minMembers: 3,
      maxMembers: input.maxMembers,
      isPrivate: input.isPrivate,
    });
    await refreshLive();
    setSelectedCircleId(res.circle.id);
    pushToast(
      'success',
      'Skill Circle created',
      `${res.circle.title} is forming (invite classmates to reach 3 confirmed members).`,
    );
  };

  const handleInvitePeerToCircle = async (
    circleId: string,
    peerId: string,
    peerName: string,
  ) => {
    if (isDemoMode) {
      setState((prev) => ({
        ...prev,
        circles: prev.circles.map((c) =>
          c.id === circleId ? { ...c, pendingInvites: c.pendingInvites + 1 } : c,
        ),
      }));
      pushToast('success', 'Invitation sent', `Invited ${peerName} to join this Skill Circle.`);
      return;
    }

    try {
      await circleService.invite(circleId, peerId);
      await refreshLive();
      pushToast(
        'success',
        'Invitation sent',
        `Invited ${peerName} (pending until they accept).`,
      );
    } catch (err) {
      pushToast(
        'error',
        'Invitation failed',
        getErrorMessage(err, 'Unable to invite classmate to this circle.'),
      );
    }
  };

  const handleAddCircleNote = async (circleId: string, content: string) => {
    if (isDemoMode) {
      setState((prev) => ({
        ...prev,
        circles: prev.circles.map((c) =>
          c.id === circleId
            ? {
                ...c,
                notes: [
                  {
                    id: `note-${Date.now()}`,
                    authorName: prev.profile.name,
                    timestamp: 'Just now',
                    content,
                  },
                  ...(c.notes ?? []),
                ],
              }
            : c,
        ),
      }));
      pushToast('success', 'Note posted', 'Shared with Skill Circle members.');
      return;
    }

    try {
      await circleService.addNote(circleId, content);
      await refreshLive();
      pushToast('success', 'Note posted', 'Shared with confirmed circle members.');
    } catch (err) {
      pushToast('error', 'Could not post note', getErrorMessage(err, 'Unable to save circle note.'));
    }
  };

  // Sessions Actions
  const handleOpenScheduleModal = (defaultPartner?: string) => {
    setScheduleDefaultPartner(defaultPartner);
    setScheduleModalOpen(true);
  };

  const handleCreateSession = async (payload: CreateSessionFormPayload) => {
    if (isDemoMode) {
      const newSession: LearningSession = {
        id: `sess-${Date.now()}`,
        title: payload.title,
        status: 'Confirmed',
        dateLabel: formatRelativeDate(payload.scheduledDate),
        scheduledDateIso: payload.scheduledDate,
        startTime: payload.startTime,
        endTime: payload.endTime,
        timeRange: `${payload.startTime} – ${payload.endTime}`,
        contextLabel: `${payload.partnerOrCircle} · ${payload.sessionType} · ${payload.location}`,
        location: payload.location,
        durationHours: payload.durationHours,
        partnerOrCircle: payload.partnerOrCircle,
        circleId: payload.circleId,
        connectionId: payload.connectionId,
        type: payload.sessionType,
        agenda: payload.agenda,
        feedbackSubmitted: false,
      };
      setState((prev) => ({
        ...prev,
        sessions: [newSession, ...prev.sessions],
      }));
      pushToast('success', 'Session scheduled', `${newSession.title} · ${newSession.dateLabel}`);
      return;
    }

    await sessionService.create({
      topic: payload.title,
      agenda: payload.agenda,
      sessionType: payload.sessionType === 'Skill Circle' ? 'circle' : 'connection',
      circleId: payload.sessionType === 'Skill Circle' ? payload.circleId : undefined,
      connectionId: payload.sessionType === '1:1 Exchange' ? payload.connectionId : undefined,
      scheduledDate: payload.scheduledDate,
      startTime: payload.startTime,
      endTime: payload.endTime,
      durationHours: payload.durationHours,
      location: payload.location,
    });
    await refreshLive();
    pushToast('success', 'Session scheduled', `${payload.title} · ${payload.scheduledDate}`);
  };

  const handleConfirmSession = async (sessionId: string) => {
    if (isDemoMode) {
      setState((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === sessionId ? { ...s, status: 'Confirmed' } : s,
        ),
      }));
      pushToast('success', 'Session confirmed', 'Marked as confirmed.');
      return;
    }

    try {
      await sessionService.updateStatus(sessionId, 'confirmed');
      await refreshLive();
      pushToast('success', 'Session confirmed', 'Participants can now prepare for this session.');
    } catch (err) {
      pushToast('error', 'Update failed', getErrorMessage(err, 'Unable to confirm session.'));
    }
  };

  const handleCompleteSession = async (sessionId: string, completionSummary?: string) => {
    const session = state.sessions.find((s) => s.id === sessionId);
    if (!session || session.status === 'Completed') return;

    if (isDemoMode) {
      setState((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === sessionId ? { ...s, status: 'Completed' } : s,
        ),
        sessionsCompletedCount: prev.sessionsCompletedCount + 1,
        learningHoursCount: Math.round((prev.learningHoursCount + session.durationHours) * 100) / 100,
      }));
      pushToast(
        'success',
        'Session completed',
        `Logged ${session.durationHours}h to your learning progress.`,
      );
      return;
    }

    try {
      await sessionService.updateStatus(sessionId, 'completed', completionSummary);
      await refreshLive();
      pushToast(
        'success',
        'Session completed',
        `Logged ${session.durationHours}h. Peer feedback is now unlocked.`,
      );
    } catch (err) {
      pushToast('error', 'Update failed', getErrorMessage(err, 'Unable to complete session.'));
    }
  };

  const handleCancelSession = async (sessionId: string) => {
    const session = state.sessions.find((s) => s.id === sessionId);
    if (isDemoMode) {
      setState((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === sessionId ? { ...s, status: 'Cancelled' } : s,
        ),
      }));
      if (session) pushToast('warning', 'Session cancelled', session.title);
      return;
    }

    try {
      await sessionService.updateStatus(sessionId, 'cancelled');
      await refreshLive();
      if (session) pushToast('warning', 'Session cancelled', session.title);
    } catch (err) {
      pushToast('error', 'Cancel failed', getErrorMessage(err, 'Unable to cancel session.'));
    }
  };

  const handleRecordSessionProgress = async (
    sessionId: string,
    summary: string,
    skillsPracticed: string[],
  ) => {
    if (isDemoMode) {
      setState((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === sessionId
            ? {
                ...s,
                progressNotes: [
                  {
                    id: `pn-${Date.now()}`,
                    authorName: prev.profile.name,
                    summary,
                    skillsPracticed,
                    recordedAt: 'Just now',
                  },
                  ...(s.progressNotes ?? []),
                ],
              }
            : s,
        ),
      }));
      pushToast('success', 'Progress logged', 'Added session takeaway.');
      return;
    }

    await sessionService.recordProgress(sessionId, summary, skillsPracticed);
    await refreshLive();
    pushToast('success', 'Progress logged', 'Saved session progress note.');
  };

  // Progress Actions
  const handleToggleMilestone = async (trackId: string, milestoneId: string) => {
    const track = state.skillTracks.find((t) => t.id === trackId);
    const milestone = track?.milestones.find((m) => m.id === milestoneId);
    if (!track || !milestone) return;

    if (isDemoMode) {
      setState((prev) => ({
        ...prev,
        skillTracks: prev.skillTracks.map((t) => {
          if (t.id !== trackId) return t;
          const nextMilestones = t.milestones.map((m) =>
            m.id === milestoneId ? { ...m, done: !m.done } : m,
          );
          return {
            ...t,
            milestones: nextMilestones,
            percent: calculateTrackPercent(nextMilestones),
          };
        }),
      }));
      return;
    }

    try {
      await progressService.toggleMilestone(trackId, milestoneId, !milestone.done);
      await refreshLive();
    } catch (err) {
      pushToast('error', 'Update failed', getErrorMessage(err, 'Unable to update milestone.'));
    }
  };

  const handleAddTrack = async (
    name: string,
    accent: SkillTrack['accent'],
    milestones: string[],
  ) => {
    if (isDemoMode) {
      const newTrack: SkillTrack = {
        id: `track-${Date.now()}`,
        name,
        accent,
        percent: 0,
        milestones: milestones.map((label, idx) => ({
          id: `m-${Date.now()}-${idx}`,
          label,
          done: false,
        })),
      };
      setState((prev) => ({
        ...prev,
        skillTracks: [...prev.skillTracks, newTrack],
      }));
      pushToast('success', 'Skill track created', `Tracking ${milestones.length} milestones for ${name}.`);
      return;
    }

    await progressService.createTrack({ skillName: name, accent, milestones });
    await refreshLive();
    pushToast('success', 'Skill track created', `Saved ${name} with ${milestones.length} milestones.`);
  };

  const handleDeleteTrack = async (trackId: string) => {
    if (isDemoMode) {
      setState((prev) => ({
        ...prev,
        skillTracks: prev.skillTracks.filter((t) => t.id !== trackId),
      }));
      pushToast('info', 'Track deleted', 'Removed skill track.');
      return;
    }

    try {
      await progressService.deleteTrack(trackId);
      await refreshLive();
      pushToast('info', 'Track deleted', 'Removed skill track.');
    } catch (err) {
      pushToast('error', 'Delete failed', getErrorMessage(err, 'Unable to delete track.'));
    }
  };

  // Feedback Actions
  const handleSubmitFeedback = async (payload: FeedbackSubmissionPayload) => {
    if (isDemoMode) {
      setState((prev) => {
        const nextEntries = [
          {
            id: `fb-${Date.now()}`,
            fromName: prev.profile.name,
            fromRole: `Feedback to ${payload.partnerName}`,
            sessionId: payload.sessionId,
            sessionTitle: payload.sessionTitle,
            rating: payload.rating,
            comment: payload.comment,
            date: 'Just now',
            direction: 'given' as const,
          },
          ...prev.feedbackEntries,
        ];
        return {
          ...prev,
          feedbackEntries: nextEntries,
          avgPeerRating: calculateAverageRating(nextEntries, prev.avgPeerRating),
          sessions: prev.sessions.map((s) =>
            s.id === payload.sessionId ? { ...s, feedbackSubmitted: true } : s,
          ),
        };
      });
      pushToast('success', 'Feedback submitted', `Thank you for reviewing ${payload.sessionTitle}.`);
      return;
    }

    if (!payload.toUserId) {
      throw new Error('Select a peer participant from this session to review.');
    }

    await feedbackService.submit({
      sessionId: payload.sessionId,
      toUserId: payload.toUserId,
      rating: payload.rating,
      comment: payload.comment,
    });
    await refreshLive();
    pushToast('success', 'Feedback submitted', `Saved your review for ${payload.partnerName}.`);
  };

  // Notifications & Settings
  const handleMarkAllRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, unread: false })),
    }));
  };

  const handleNotificationClick = (item: NotificationItem) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === item.id ? { ...n, unread: false } : n,
      ),
    }));
    navigateTab(item.targetTab);
  };

  const handleUpdateSettings = async (partial: Partial<AppSettings>) => {
    const nextPrefs: AppSettings = { ...uiPrefs, ...partial };
    setUiPrefs(nextPrefs);
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));

    if (!isDemoMode && user && typeof partial.publicDirectory === 'boolean') {
      try {
        const res = await profileService.updateMe({ publicDirectory: partial.publicDirectory });
        updateAuthUser(res.profile);
        pushToast(
          'success',
          'Directory visibility updated',
          partial.publicDirectory
            ? 'Your profile is now discoverable by classmates.'
            : 'Your profile is now hidden from Campus Discovery.',
        );
      } catch (err) {
        pushToast('error', 'Save failed', getErrorMessage(err, 'Unable to update directory visibility.'));
      }
    }
  };

  const handleChangePassword = async (currentPassword: string, newPassword: string) => {
    if (isDemoMode) {
      pushToast('info', 'Demo mode', 'Sign in with a real account to update your password.');
      return;
    }
    await authService.changePassword(currentPassword, newPassword);
    pushToast('success', 'Password updated', 'Your password was changed and your session refreshed.');
  };

  const handleResetDemoData = () => {
    if (!isDemoMode) return;
    setState({ ...INITIAL_STATE, settings: { ...INITIAL_STATE.settings, ...uiPrefs } });
    setSimulateError(false);
    setSelectedCircleId(null);
    pushToast('info', 'Demo data restored', 'Offline sample records were reset.');
  };

  const handleGlobalSearchSubmit = () => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return;
    const matchesCircle = state.circles.some((c) =>
      `${c.name} ${c.focusSkills.join(' ')}`.toLowerCase().includes(q),
    );
    if (matchesCircle && activeTab === 'circles') {
      return;
    }
    navigateTab('discover');
  };

  const incomingCount = state.peers.filter((p) => p.connectionStatus === 'incoming').length;
  const selectedStudent = state.peers.find((p) => p.id === selectedStudentId) ?? null;
  const selectedSession = state.sessions.find((s) => s.id === selectedSessionId) ?? null;
  const selectedCircle = state.circles.find((c) => c.id === selectedCircleId) ?? null;

  // Initial session restoration loader for protected routes
  if (authLoading && route === 'app') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-background dark:bg-dark-background p-gutter-lg">
        <div className="w-full max-w-lg">
          <LoadingState label="Restoring your CampusCircle student session..." />
        </div>
      </div>
    );
  }

  // Render Public Pages (Landing / Login / Register)
  if (route === 'landing') {
    return (
      <>
        <LandingPage
          onNavigateLogin={() => {
            exitDemoMode();
            setRoute('login');
          }}
          onNavigateRegister={() => {
            exitDemoMode();
            setRoute('register');
          }}
          onEnterDemoDashboard={handleDemoSignIn}
          darkMode={uiPrefs.darkMode}
          onToggleDarkMode={() => handleUpdateSettings({ darkMode: !uiPrefs.darkMode })}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  if (route === 'login') {
    return (
      <>
        <LoginPage
          onLogin={handleLogin}
          onDemoSignIn={handleDemoSignIn}
          onGoRegister={() => setRoute('register')}
          onGoLanding={() => setRoute('landing')}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  if (route === 'register') {
    return (
      <>
        <RegisterPage
          onRegister={handleRegister}
          onGoLogin={() => setRoute('login')}
          onGoLanding={() => setRoute('landing')}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // Render Authenticated Student Workspace (Live MongoDB or explicit Offline Demo Mode)
  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={navigateTab}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        incomingCount={incomingCount}
        profile={state.profile}
        onLogout={handleLogout}
      />

      <MobileNav
        activeTab={activeTab}
        onSelectTab={navigateTab}
        drawerOpen={mobileDrawerOpen}
        onCloseDrawer={() => setMobileDrawerOpen(false)}
        incomingCount={incomingCount}
        onLogout={handleLogout}
      />

      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        {isDemoMode && (
          <div className="bg-light-secondary-container/70 dark:bg-dark-secondary-container/40 border-b border-light-outline-variant dark:border-dark-outline-variant px-gutter-md lg:px-gutter-lg py-2 flex flex-wrap items-center justify-between gap-gutter-sm">
            <p className="font-body text-body-sm text-light-on-secondary-container dark:text-dark-on-secondary-container">
              <strong className="font-semibold">Offline Demo Mode</strong> — viewing sample Microtek College data. Changes are not saved to MongoDB.
            </p>
            <div className="flex items-center gap-gutter-xs">
              <button
                type="button"
                onClick={() => handleExitDemoToRoute('login')}
                className="px-gutter-sm py-1 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => handleExitDemoToRoute('register')}
                className="px-gutter-sm py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-sm cursor-pointer"
              >
                Create Account
              </button>
            </div>
          </div>
        )}

        <TopHeader
          searchQuery={globalSearch}
          onSearchChange={setGlobalSearch}
          onSearchSubmit={handleGlobalSearchSubmit}
          notifications={state.notifications}
          onMarkAllRead={handleMarkAllRead}
          onNotificationClick={handleNotificationClick}
          onOpenMobileDrawer={() => setMobileDrawerOpen(true)}
          onOpenProfile={() => navigateTab('profile')}
          profile={state.profile}
        />

        <main className="max-w-7xl w-full mx-auto px-gutter-md lg:px-gutter-lg py-gutter-lg">
          {!isDemoMode && workspaceLoading ? (
            <LoadingState label="Loading your Microtek College workspace..." />
          ) : !isDemoMode && workspaceError ? (
            <ErrorState
              title={workspaceError.title}
              message={workspaceError.message}
              onRetry={() => {
                if (user) void loadLiveWorkspace(user, true);
              }}
            />
          ) : (
            <>
              {!isDemoMode && pendingInitialSkills.length > 0 && (
                <div
                  role="alert"
                  className="mb-gutter-lg p-gutter-md rounded-md border border-warning-container bg-warning-container/40 text-on-warning-container flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
                >
                  <div className="flex flex-col gap-1">
                    <p className="font-title text-title-md">
                      Your account is ready, but some starter skills could not be saved:
                    </p>
                    <ul className="list-disc pl-5 font-body text-body-sm space-y-0.5">
                      {pendingInitialSkills.map((skill) => (
                        <li key={`${skill.type}-${skill.name}`}>
                          <span className="font-semibold">{skill.name}</span> (
                          {skill.type === 'teach' ? 'Teach' : 'Learn'}): {skill.reason}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="flex items-center gap-gutter-xs shrink-0">
                    <button
                      type="button"
                      disabled={retryingInitialSkills}
                      onClick={() => void handleRetryPendingInitialSkills()}
                      className="px-gutter-md py-gutter-xs rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md disabled:opacity-60 cursor-pointer"
                    >
                      {retryingInitialSkills ? 'Retrying…' : 'Retry Saving Skills'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingInitialSkills([])}
                      className="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              )}

              {!isDemoMode && Object.keys(moduleErrors).length > 0 && (
                <div
                  role="alert"
                  className="mb-gutter-lg p-gutter-md rounded-md border border-light-error/30 dark:border-dark-error/30 bg-light-error-container/30 dark:bg-dark-error-container/25 text-light-on-error-container dark:text-dark-on-error-container flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
                >
                  <div className="flex flex-col gap-1">
                    <p className="font-title text-title-md">
                      Some workspace sections could not be loaded. Other sections remain available.
                    </p>
                    <div className="flex flex-wrap gap-gutter-xs mt-1">
                      {(Object.keys(moduleErrors) as WorkspaceModuleKey[]).map((key) => (
                        <button
                          key={key}
                          type="button"
                          disabled={Boolean(retryingModules[key])}
                          onClick={() => void retryWorkspaceModule(key)}
                          className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded border border-light-error/40 dark:border-dark-error/40 bg-light-surface-container-lowest dark:bg-dark-surface-container font-label text-label-sm text-light-on-surface dark:text-dark-on-surface cursor-pointer disabled:opacity-60"
                        >
                          <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                            refresh
                          </span>
                          {retryingModules[key]
                            ? `Retrying ${WORKSPACE_MODULE_LABELS[key]}…`
                            : `Retry ${WORKSPACE_MODULE_LABELS[key]}`}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void retryAllFailedModules()}
                    className="px-gutter-md py-gutter-xs rounded bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error font-label text-label-md shrink-0 cursor-pointer"
                  >
                    Retry Failed
                  </button>
                </div>
              )}

              {activeTab === 'dashboard' && (
                <DashboardView
                  state={state}
                  moduleErrors={moduleErrors}
                  retryingModules={retryingModules}
                  onRetryModule={(key) => void retryWorkspaceModule(key)}
                  onNavigateTab={navigateTab}
                  onOpenStudent={(peer) => setSelectedStudentId(peer.id)}
                  onSendRequest={handleSendRequest}
                  onAcceptRequest={handleAcceptRequest}
                  onOpenCircle={handleOpenCircle}
                  onOpenSession={(session) => setSelectedSessionId(session.id)}
                  onOpenScheduleModal={handleOpenScheduleModal}
                />
              )}

              {activeTab === 'discover' && (
                <DiscoverStudentsView
                  peers={state.peers}
                  initialSearch={globalSearch}
                  simulateError={isDemoMode && simulateError}
                  onClearSimulatedError={() => setSimulateError(false)}
                  onRefresh={!isDemoMode ? refreshLive : undefined}
                  onOpenStudent={(peer) => setSelectedStudentId(peer.id)}
                  onSendRequest={handleSendRequest}
                  onAcceptRequest={handleAcceptRequest}
                  onScheduleWithPeer={(peerName) => handleOpenScheduleModal(peerName)}
                />
              )}

              {activeTab === 'skills' && (
                <MySkillsView
                  teachSkills={state.teachSkills}
                  learnSkills={state.learnSkills}
                  onAddSkill={handleAddSkill}
                  onUpdateSkill={handleUpdateSkill}
                  onDeleteSkill={handleDeleteSkill}
                />
              )}

              {activeTab === 'connections' && (
                <ConnectionsView
                  peers={state.peers}
                  onAcceptRequest={handleAcceptRequest}
                  onDeclineRequest={handleDeclineRequest}
                  onCancelRequest={handleCancelRequest}
                  onRemoveConnection={handleRemoveConnection}
                  onOpenStudent={(peer) => setSelectedStudentId(peer.id)}
                  onScheduleWithPeer={(peerName) => handleOpenScheduleModal(peerName)}
                  onGoDiscover={() => navigateTab('discover')}
                />
              )}

              {activeTab === 'circles' &&
                (selectedCircle ? (
                  <CircleDetailsView
                    circle={selectedCircle}
                    peers={state.peers}
                    sessions={state.sessions}
                    onBack={() => setSelectedCircleId(null)}
                    onToggleJoinCircle={handleToggleJoinCircle}
                    onRespondInvitation={handleRespondCircleInvitation}
                    onCompleteCircle={handleCompleteCircle}
                    onInvitePeer={handleInvitePeerToCircle}
                    onAddNote={handleAddCircleNote}
                    onOpenStudent={(peer) => setSelectedStudentId(peer.id)}
                    onOpenSession={(session) => setSelectedSessionId(session.id)}
                    onScheduleCircleSession={(circleName) => handleOpenScheduleModal(circleName)}
                  />
                ) : (
                  <SkillCirclesView
                    circles={state.circles}
                    initialSearch={globalSearch}
                    simulateError={isDemoMode && simulateError}
                    onClearSimulatedError={() => setSimulateError(false)}
                    onOpenCircle={handleOpenCircle}
                    onToggleJoinCircle={handleToggleJoinCircle}
                    onRespondInvitation={handleRespondCircleInvitation}
                    onCreateCircle={handleCreateCircle}
                  />
                ))}

              {activeTab === 'sessions' && (
                <SessionsView
                  sessions={state.sessions}
                  onOpenSession={(session) => setSelectedSessionId(session.id)}
                  onOpenScheduleModal={() => handleOpenScheduleModal()}
                  onConfirmSession={handleConfirmSession}
                  onCompleteSession={(id) => void handleCompleteSession(id)}
                  onOpenFeedback={(sessionId) => {
                    setPreselectedFeedbackSessionId(sessionId);
                    navigateTab('feedback');
                  }}
                />
              )}

              {activeTab === 'progress' && (
                <ProgressView
                  sessionsCompletedCount={state.sessionsCompletedCount}
                  learningHoursCount={state.learningHoursCount}
                  avgPeerRating={state.avgPeerRating}
                  skillTracks={state.skillTracks}
                  completedSessions={state.sessions.filter((s) => s.status === 'Completed')}
                  onToggleMilestone={handleToggleMilestone}
                  onAddTrack={handleAddTrack}
                  onDeleteTrack={handleDeleteTrack}
                />
              )}

              {activeTab === 'feedback' && (
                <FeedbackView
                  currentUserId={state.profile.id}
                  entries={state.feedbackEntries}
                  avgPeerRating={state.avgPeerRating}
                  sessions={state.sessions}
                  preselectedSessionId={preselectedFeedbackSessionId}
                  onClearPreselectedSession={() => setPreselectedFeedbackSessionId(undefined)}
                  onSubmitFeedback={handleSubmitFeedback}
                />
              )}

              {activeTab === 'profile' && (
                <ProfileView
                  profile={state.profile}
                  teachSkills={state.teachSkills}
                  learnSkills={state.learnSkills}
                  onSaveProfile={handleSaveProfile}
                  onNavigateSkills={() => navigateTab('skills')}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsView
                  settings={state.settings}
                  isDemoMode={isDemoMode}
                  simulateError={simulateError}
                  onUpdateSettings={handleUpdateSettings}
                  onToggleSimulateError={() => {
                    setSimulateError((prev) => !prev);
                    pushToast(
                      'info',
                      !simulateError ? 'Error preview enabled' : 'Error preview disabled',
                      'Check Discover Students or Skill Circles to inspect the error state.',
                    );
                  }}
                  onResetDemoData={handleResetDemoData}
                  onChangePassword={handleChangePassword}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Reusable Cross-Page Modals */}
      <StudentDetailModal
        peer={selectedStudent}
        onClose={() => setSelectedStudentId(null)}
        onSendRequest={handleSendRequest}
        onAcceptRequest={handleAcceptRequest}
        onCancelRequest={handleCancelRequest}
        onScheduleWithPeer={(peerName) => handleOpenScheduleModal(peerName)}
      />

      <SessionDetailModal
        session={selectedSession}
        onClose={() => setSelectedSessionId(null)}
        onConfirmSession={handleConfirmSession}
        onCompleteSession={handleCompleteSession}
        onCancelSession={handleCancelSession}
        onRecordProgress={handleRecordSessionProgress}
        onOpenFeedback={(sessionId) => {
          setPreselectedFeedbackSessionId(sessionId);
          navigateTab('feedback');
        }}
      />

      <ScheduleSessionModal
        open={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        defaultPartner={scheduleDefaultPartner}
        peers={state.peers}
        circles={state.circles}
        onCreateSession={handleCreateSession}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  const [expiredHandler, setExpiredHandler] = useState<(() => void) | null>(null);

  const handleBindSessionExpired = useCallback((cb: () => void) => {
    setExpiredHandler(() => cb);
  }, []);

  const handleSessionExpired = useCallback(() => {
    expiredHandler?.();
  }, [expiredHandler]);

  return (
    <AuthProvider onSessionExpired={handleSessionExpired}>
      <CampusCircleWorkspace onBindSessionExpired={handleBindSessionExpired} />
    </AuthProvider>
  );
}
