/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { MobileNav } from './components/MobileNav';
import { ScheduleSessionModal } from './components/ScheduleSessionModal';
import { SessionDetailModal } from './components/SessionDetailModal';
import { Sidebar } from './components/Sidebar';
import { StudentDetailModal } from './components/StudentDetailModal';
import { ToastContainer } from './components/ToastContainer';
import { TopHeader } from './components/TopHeader';
import { INITIAL_STATE } from './data/initialData';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage, RegisterPayload } from './pages/RegisterPage';
import {
  AppRoute,
  AppSettings,
  AppState,
  LearningSession,
  NavTab,
  NotificationItem,
  SkillCircle,
  SkillItem,
  SkillTrack,
  StudentPeer,
  ToastMessage,
  UserProfile,
} from './types';
import {
  calculateAverageRating,
  calculateTrackPercent,
  computeCircleAfterMembershipToggle,
} from './utils/campusLogic';
import { CircleDetailsView } from './views/CircleDetailsView';
import { ConnectionsView } from './views/ConnectionsView';
import { DashboardView } from './views/DashboardView';
import { DiscoverStudentsView } from './views/DiscoverStudentsView';
import { FeedbackView } from './views/FeedbackView';
import { MySkillsView } from './views/MySkillsView';
import { ProfileView } from './views/ProfileView';
import { ProgressView } from './views/ProgressView';
import { SettingsView } from './views/SettingsView';
import { SessionsView } from './views/SessionsView';
import { SkillCirclesView } from './views/SkillCirclesView';

const STORAGE_KEY = 'campuscircle_microtek_v2';

function loadInitialState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || !parsed.profile || !Array.isArray(parsed.peers)) {
      return INITIAL_STATE;
    }
    return { ...INITIAL_STATE, ...parsed };
  } catch {
    return INITIAL_STATE;
  }
}

function getInitialRoute(): AppRoute {
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') return 'app';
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

export default function App() {
  const [state, setState] = useState<AppState>(() => loadInitialState());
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
  const [preselectedFeedbackSession, setPreselectedFeedbackSession] = useState<string | undefined>(
    undefined,
  );
  const [simulateError, setSimulateError] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Persist frontend state locally
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues in private browsing
    }
  }, [state]);

  // Sync dark mode on documentElement
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.settings.darkMode]);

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
      }, 3200);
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

  // Auth handlers (frontend preview state)
  const handleLoginSuccess = (email: string) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        email: email || prev.profile.email,
      },
    }));
    setRoute('app');
    setActiveTab('dashboard');
    pushToast('success', 'Signed in', `Welcome back, ${state.profile.name}.`);
  };

  const handleDemoSignIn = () => {
    setRoute('app');
    setActiveTab('dashboard');
    pushToast('info', 'Demo Student Dashboard', 'Signed in as Aarav Sharma (BCA · Microtek College).');
  };

  const handleRegisterSuccess = (payload: RegisterPayload) => {
    const shortMajor = payload.major.trim();
    setState((prev) => {
      const nextTeach = payload.initialTeachSkill
        ? [
            {
              id: `teach-${Date.now()}`,
              name: payload.initialTeachSkill,
              level: 'Intermediate' as const,
              category: 'Programming',
              description: 'Added during student registration.',
            },
            ...prev.teachSkills,
          ]
        : prev.teachSkills;
      const nextLearn = payload.initialLearnSkill
        ? [
            {
              id: `learn-${Date.now()}`,
              name: payload.initialLearnSkill,
              level: 'Beginner' as const,
              category: 'Frontend',
              description: 'Added during student registration.',
            },
            ...prev.learnSkills,
          ]
        : prev.learnSkills;

      return {
        ...prev,
        profile: {
          ...prev.profile,
          name: payload.name,
          email: payload.email,
          major: payload.major,
          year: payload.year,
          university: payload.university,
          shortRole: `${shortMajor} · ${payload.year}`,
        },
        teachSkills: nextTeach,
        learnSkills: nextLearn,
      };
    });
    setRoute('app');
    setActiveTab('dashboard');
    pushToast('success', 'Student account created', `Welcome to CampusCircle, ${payload.name}!`);
  };

  const handleLogout = () => {
    setRoute('landing');
    setSelectedCircleId(null);
    pushToast('info', 'Signed out', 'Returned to the CampusCircle landing page.');
  };

  // Peer / Connection Actions
  const handleSendRequest = (peerId: string) => {
    const peer = state.peers.find((p) => p.id === peerId);
    if (!peer) return;
    setState((prev) => ({
      ...prev,
      peers: prev.peers.map((p) =>
        p.id === peerId ? { ...p, connectionStatus: 'sent' } : p,
      ),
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
  };

  const handleAcceptRequest = (peerId: string) => {
    const peer = state.peers.find((p) => p.id === peerId);
    if (!peer) return;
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
  };

  const handleDeclineRequest = (peerId: string) => {
    const peer = state.peers.find((p) => p.id === peerId);
    setState((prev) => ({
      ...prev,
      peers: prev.peers.map((p) =>
        p.id === peerId ? { ...p, connectionStatus: 'none' } : p,
      ),
    }));
    if (peer) pushToast('info', 'Request declined', `Declined request from ${peer.name}.`);
  };

  const handleCancelRequest = (peerId: string) => {
    const peer = state.peers.find((p) => p.id === peerId);
    setState((prev) => ({
      ...prev,
      peers: prev.peers.map((p) =>
        p.id === peerId ? { ...p, connectionStatus: 'none' } : p,
      ),
    }));
    if (peer) pushToast('info', 'Request cancelled', `Cancelled pending request to ${peer.name}.`);
  };

  const handleRemoveConnection = (peerId: string) => {
    const peer = state.peers.find((p) => p.id === peerId);
    setState((prev) => ({
      ...prev,
      peers: prev.peers.map((p) =>
        p.id === peerId ? { ...p, connectionStatus: 'none' } : p,
      ),
    }));
    if (peer) pushToast('info', 'Connection removed', `Removed ${peer.name} from connections.`);
  };

  // Skills CRUD
  const handleAddSkill = (list: 'teach' | 'learn', item: Omit<SkillItem, 'id'>) => {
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
  };

  const handleUpdateSkill = (list: 'teach' | 'learn', item: SkillItem) => {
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
  };

  const handleDeleteSkill = (list: 'teach' | 'learn', skillId: string) => {
    const target =
      list === 'teach'
        ? state.teachSkills.find((s) => s.id === skillId)
        : state.learnSkills.find((s) => s.id === skillId);
    setState((prev) => ({
      ...prev,
      teachSkills:
        list === 'teach' ? prev.teachSkills.filter((s) => s.id !== skillId) : prev.teachSkills,
      learnSkills:
        list === 'learn' ? prev.learnSkills.filter((s) => s.id !== skillId) : prev.learnSkills,
    }));
    if (target) pushToast('info', 'Skill removed', `Removed ${target.name} from your profile.`);
  };

  // Profile Save
  const handleSaveProfile = (updated: UserProfile) => {
    setState((prev) => ({ ...prev, profile: updated }));
    pushToast('success', 'Profile saved', 'Your academic details and availability were updated.');
  };

  // Circles Actions
  const handleOpenCircle = (circle: SkillCircle) => {
    setActiveTab('circles');
    setSelectedCircleId(circle.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleJoinCircle = (circleId: string) => {
    const circle = state.circles.find((c) => c.id === circleId);
    if (!circle) return;
    const updatedCircle = computeCircleAfterMembershipToggle(
      circle,
      state.profile.name,
      state.profile.avatarUrl,
    );
    setState((prev) => ({
      ...prev,
      circles: prev.circles.map((c) => (c.id === circleId ? updatedCircle : c)),
      activities: [
        {
          id: `act-${Date.now()}`,
          icon: 'groups',
          accent: 'secondary',
          text: updatedCircle.joined
            ? `Joined ${updatedCircle.name} Skill Circle`
            : `Left ${updatedCircle.name} Skill Circle`,
          timestamp: 'Just now',
        },
        ...prev.activities,
      ],
    }));
    pushToast(
      updatedCircle.joined ? 'success' : 'info',
      updatedCircle.joined ? 'Joined Skill Circle' : 'Left Skill Circle',
      updatedCircle.name,
    );
  };

  const handleCreateCircle = (input: {
    name: string;
    goal: string;
    description: string;
    maxMembers: number;
    location: string;
    nextMeeting: string;
    focusSkills: string[];
  }) => {
    const newCircle: SkillCircle = {
      id: `circle-${Date.now()}`,
      name: input.name,
      status: 'Forming',
      goal: `${input.goal} · 1/${input.maxMembers} confirmed`,
      description: input.description,
      confirmedCount: 1,
      maxMembers: input.maxMembers,
      pendingInvites: 0,
      nextMeeting: input.nextMeeting,
      location: input.location,
      focusSkills: input.focusSkills,
      memberAvatars: [
        {
          name: state.profile.name,
          avatarUrl: state.profile.avatarUrl,
          role: 'Circle Lead',
        },
      ],
      joined: true,
      notes: [],
    };
    setState((prev) => ({
      ...prev,
      circles: [newCircle, ...prev.circles],
      activities: [
        {
          id: `act-${Date.now()}`,
          icon: 'groups',
          accent: 'primary',
          text: `Created Skill Circle: ${newCircle.name}`,
          timestamp: 'Just now',
        },
        ...prev.activities,
      ],
    }));
    setSelectedCircleId(newCircle.id);
    pushToast('success', 'Skill Circle created', `${newCircle.name} is now forming.`);
  };

  const handleInvitePeerToCircle = (circleId: string, peerName: string) => {
    setState((prev) => ({
      ...prev,
      circles: prev.circles.map((c) =>
        c.id === circleId ? { ...c, pendingInvites: c.pendingInvites + 1 } : c,
      ),
    }));
    pushToast('success', 'Invitation sent', `Invited ${peerName} to join this Skill Circle.`);
  };

  const handleAddCircleNote = (circleId: string, content: string) => {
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
  };

  // Sessions Actions
  const handleOpenScheduleModal = (defaultPartner?: string) => {
    setScheduleDefaultPartner(defaultPartner);
    setScheduleModalOpen(true);
  };

  const handleCreateSession = (sessionData: Omit<LearningSession, 'id'>) => {
    const newSession: LearningSession = {
      ...sessionData,
      id: `sess-${Date.now()}`,
    };
    setState((prev) => ({
      ...prev,
      sessions: [newSession, ...prev.sessions],
      activities: [
        {
          id: `act-${Date.now()}`,
          icon: 'calendar_today',
          accent: 'primary',
          text: `Scheduled "${newSession.title}" with ${newSession.partnerOrCircle}`,
          timestamp: 'Just now',
        },
        ...prev.activities,
      ],
    }));
    pushToast('success', 'Session scheduled', `${newSession.title} · ${newSession.dateLabel}`);
  };

  const handleCompleteSession = (sessionId: string) => {
    const session = state.sessions.find((s) => s.id === sessionId);
    if (!session || session.status === 'Completed') return;
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === sessionId ? { ...s, status: 'Completed' } : s,
      ),
      sessionsCompletedCount: prev.sessionsCompletedCount + 1,
      learningHoursCount: Math.round((prev.learningHoursCount + session.durationHours) * 100) / 100,
      activities: [
        {
          id: `act-${Date.now()}`,
          icon: 'check_circle',
          accent: 'tertiary',
          text: `Completed "${session.title}" (+${session.durationHours}h logged)`,
          timestamp: 'Just now',
        },
        ...prev.activities,
      ],
    }));
    pushToast('success', 'Session completed', `Logged ${session.durationHours}h to your learning progress.`);
  };

  const handleCancelSession = (sessionId: string) => {
    const session = state.sessions.find((s) => s.id === sessionId);
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === sessionId ? { ...s, status: 'Cancelled' } : s,
      ),
    }));
    if (session) pushToast('warning', 'Session cancelled', session.title);
  };

  // Progress Actions
  const handleToggleMilestone = (trackId: string, milestoneId: string) => {
    setState((prev) => ({
      ...prev,
      skillTracks: prev.skillTracks.map((track) => {
        if (track.id !== trackId) return track;
        const nextMilestones = track.milestones.map((m) =>
          m.id === milestoneId ? { ...m, done: !m.done } : m,
        );
        return {
          ...track,
          milestones: nextMilestones,
          percent: calculateTrackPercent(nextMilestones),
        };
      }),
    }));
  };

  const handleAddTrack = (name: string, accent: SkillTrack['accent'], milestones: string[]) => {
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
  };

  // Feedback Actions
  const handleSubmitFeedback = (payload: {
    sessionTitle: string;
    partnerName: string;
    rating: number;
    comment: string;
  }) => {
    setState((prev) => {
      const nextEntries = [
        {
          id: `fb-${Date.now()}`,
          fromName: prev.profile.name,
          fromRole: `Feedback to ${payload.partnerName}`,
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
          s.title === payload.sessionTitle ? { ...s, feedbackSubmitted: true } : s,
        ),
        activities: [
          {
            id: `act-${Date.now()}`,
            icon: 'star',
            accent: 'primary',
            text: `Submitted ${payload.rating.toFixed(1)} peer feedback for ${payload.sessionTitle}`,
            timestamp: 'Just now',
          },
          ...prev.activities,
        ],
      };
    });
    pushToast('success', 'Feedback submitted', `Thank you for reviewing ${payload.sessionTitle}.`);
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

  const handleUpdateSettings = (partial: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  };

  const handleResetDemoData = () => {
    setState(INITIAL_STATE);
    setSimulateError(false);
    setSelectedCircleId(null);
    pushToast('info', 'Demo data restored', 'All CampusCircle sample records were reset.');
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

  // Render Public Pages (Landing / Login / Register)
  if (route === 'landing') {
    return (
      <>
        <LandingPage
          onNavigateLogin={() => setRoute('login')}
          onNavigateRegister={() => setRoute('register')}
          onEnterDemoDashboard={handleDemoSignIn}
          darkMode={state.settings.darkMode}
          onToggleDarkMode={() => handleUpdateSettings({ darkMode: !state.settings.darkMode })}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  if (route === 'login') {
    return (
      <>
        <LoginPage
          onSuccess={handleLoginSuccess}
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
          onSuccess={handleRegisterSuccess}
          onGoLogin={() => setRoute('login')}
          onGoLanding={() => setRoute('landing')}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // Render Authenticated Student Workspace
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
          {activeTab === 'dashboard' && (
            <DashboardView
              state={state}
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
              simulateError={simulateError}
              onClearSimulatedError={() => setSimulateError(false)}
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
                simulateError={simulateError}
                onClearSimulatedError={() => setSimulateError(false)}
                onOpenCircle={handleOpenCircle}
                onToggleJoinCircle={handleToggleJoinCircle}
                onCreateCircle={handleCreateCircle}
              />
            ))}

          {activeTab === 'sessions' && (
            <SessionsView
              sessions={state.sessions}
              onOpenSession={(session) => setSelectedSessionId(session.id)}
              onOpenScheduleModal={() => handleOpenScheduleModal()}
              onCompleteSession={handleCompleteSession}
              onOpenFeedback={(sessionTitle) => {
                setPreselectedFeedbackSession(sessionTitle);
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
            />
          )}

          {activeTab === 'feedback' && (
            <FeedbackView
              entries={state.feedbackEntries}
              avgPeerRating={state.avgPeerRating}
              sessions={state.sessions}
              preselectedSessionTitle={preselectedFeedbackSession}
              onClearPreselectedSession={() => setPreselectedFeedbackSession(undefined)}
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
              onPasswordUpdated={() =>
                pushToast('success', 'Password validated', 'Ready to submit once backend auth is connected.')
              }
            />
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
        onCompleteSession={handleCompleteSession}
        onCancelSession={handleCancelSession}
        onOpenFeedback={(sessionTitle) => {
          setPreselectedFeedbackSession(sessionTitle);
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
