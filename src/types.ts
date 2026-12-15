export type NavTab =
  | 'dashboard'
  | 'discover'
  | 'skills'
  | 'connections'
  | 'circles'
  | 'sessions'
  | 'progress'
  | 'feedback'
  | 'profile'
  | 'settings';

export type Proficiency = 'Beginner' | 'Intermediate' | 'Advanced';

export interface SkillItem {
  id: string;
  name: string;
  level: Proficiency;
  category: string;
  description?: string;
}

export type ConnectionStatus = 'none' | 'sent' | 'incoming' | 'connected';

export interface StudentPeer {
  id: string;
  name: string;
  avatarUrl?: string;
  major: string;
  year: string;
  university: string;
  matchScore: number;
  matchReasonLead: string;
  matchHighlightA: string;
  matchReasonMid: string;
  matchHighlightB: string;
  teaches: { name: string; level: Proficiency }[];
  wants: { name: string; level: Proficiency }[];
  availability: string[];
  bio: string;
  rating: number;
  sessionsCompleted: number;
  connectionStatus: ConnectionStatus;
  incomingNote?: string;
}

export type AppRoute = 'landing' | 'login' | 'register' | 'app';

export interface CircleNote {
  id: string;
  authorName: string;
  timestamp: string;
  content: string;
}

export interface SkillCircle {
  id: string;
  name: string;
  status: 'Active' | 'Forming';
  goal: string;
  description?: string;
  confirmedCount: number;
  maxMembers: number;
  pendingInvites: number;
  nextMeeting: string;
  location: string;
  focusSkills: string[];
  memberAvatars: { name: string; avatarUrl?: string; role?: string }[];
  joined: boolean;
  notes?: CircleNote[];
}

export interface LearningSession {
  id: string;
  title: string;
  status: 'Confirmed' | 'Pending' | 'Completed' | 'Cancelled';
  dateLabel: string;
  timeRange: string;
  contextLabel: string;
  location: string;
  durationHours: number;
  partnerOrCircle: string;
  type?: '1:1 Exchange' | 'Skill Circle';
  agenda?: string;
  feedbackSubmitted?: boolean;
}

export interface SkillTrack {
  id: string;
  name: string;
  percent: number;
  accent: 'tertiary' | 'secondary' | 'primary';
  milestones: { id: string; label: string; done: boolean }[];
}

export interface ActivityItem {
  id: string;
  icon: 'check_circle' | 'star' | 'groups' | 'calendar_today' | 'person_add';
  accent: 'tertiary' | 'primary' | 'secondary';
  text: string;
  timestamp: string;
}

export interface NotificationItem {
  id: string;
  text: string;
  time: string;
  unread: boolean;
  targetTab: NavTab;
}

export interface FeedbackEntry {
  id: string;
  fromName: string;
  fromRole: string;
  sessionTitle: string;
  rating: number;
  comment: string;
  date: string;
  direction: 'received' | 'given';
}

export interface AvailabilitySlot {
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri';
  morning: boolean;
  afternoon: boolean;
  evening: boolean;
}

export interface UserProfile {
  name: string;
  avatarUrl: string;
  shortRole: string;
  major: string;
  year: string;
  university: string;
  bio: string;
  email: string;
  preferredMode: 'In-person & Hybrid' | 'In-person Only' | 'Online Only';
  availability: AvailabilitySlot[];
}

export interface AppSettings {
  darkMode: boolean;
  emailDigest: boolean;
  sessionReminders: boolean;
  matchAlerts: boolean;
  publicDirectory: boolean;
}

export interface ToastMessage {
  id: string;
  variant: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}

export interface AppState {
  profile: UserProfile;
  teachSkills: SkillItem[];
  learnSkills: SkillItem[];
  peers: StudentPeer[];
  circles: SkillCircle[];
  sessions: LearningSession[];
  skillTracks: SkillTrack[];
  activities: ActivityItem[];
  notifications: NotificationItem[];
  feedbackEntries: FeedbackEntry[];
  sessionsCompletedCount: number;
  learningHoursCount: number;
  avgPeerRating: number;
  settings: AppSettings;
}
