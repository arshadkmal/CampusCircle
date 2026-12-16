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
export type CourseName = 'BCA' | 'MCA' | 'BSc IT';
export type AcademicYear = '1st Year' | '2nd Year' | '3rd Year';

export interface SkillItem {
  id: string;
  name: string;
  level: Proficiency;
  category: string;
  description?: string;
}

export type ConnectionStatus = 'none' | 'sent' | 'incoming' | 'connected';

export interface MatchReasonItem {
  factor:
    | 'skill_match'
    | 'proficiency_suitability'
    | 'reciprocal_exchange'
    | 'availability_overlap'
    | 'same_college';
  points: number;
  detail: string;
}

export interface MatchedSkillPair {
  skill: string;
  studentLevel: Proficiency;
  peerLevel: Proficiency;
}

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
  matchExplanation?: string;
  matchReasons?: MatchReasonItem[];
  matchedTheyTeachYouWant?: MatchedSkillPair[];
  matchedYouTeachTheyWant?: MatchedSkillPair[];
  isReciprocal?: boolean;
  overlappingSlots?: string[];
  teaches: { name: string; level: Proficiency; category?: string }[];
  wants: { name: string; level: Proficiency; category?: string }[];
  availability: string[];
  bio: string;
  rating: number;
  sessionsCompleted: number;
  connectionStatus: ConnectionStatus;
  connectionId?: string;
  incomingNote?: string;
}

export type AppRoute = 'landing' | 'login' | 'register' | 'app';

export interface CircleNote {
  id: string;
  authorName: string;
  timestamp: string;
  content: string;
}

export interface CircleInvitationRecord {
  userId: string;
  userName: string;
  userCourse?: string;
  userAvatarUrl?: string;
  invitedByName: string;
  status: 'pending' | 'accepted' | 'declined';
  invitedAt: string;
}

export interface SkillCircle {
  id: string;
  name: string;
  targetSkill?: string;
  status: 'Active' | 'Forming' | 'Completed';
  goal: string;
  description?: string;
  minMembers?: number;
  confirmedCount: number;
  maxMembers: number;
  pendingInvites: number;
  nextMeeting: string;
  location: string;
  focusSkills: string[];
  isPrivate?: boolean;
  ownerId?: string;
  isOwner?: boolean;
  hasPendingInvitation?: boolean;
  memberAvatars: { id?: string; name: string; avatarUrl?: string; role?: string }[];
  invitations?: CircleInvitationRecord[];
  joined: boolean;
  notes?: CircleNote[];
}

export interface SessionParticipantSummary {
  id: string;
  name: string;
  course?: string;
  academicYear?: string;
  avatarUrl?: string;
}

export interface SessionProgressNoteItem {
  id: string;
  authorName: string;
  summary: string;
  skillsPracticed: string[];
  recordedAt: string;
}

export interface LearningSession {
  id: string;
  title: string;
  status: 'Confirmed' | 'Pending' | 'Completed' | 'Cancelled';
  backendStatus?: 'scheduled' | 'confirmed' | 'completed' | 'cancelled';
  dateLabel: string;
  scheduledDateIso?: string;
  startTime?: string;
  endTime?: string;
  timeRange: string;
  contextLabel: string;
  location: string;
  durationHours: number;
  partnerOrCircle: string;
  circleId?: string | null;
  connectionId?: string | null;
  participants?: SessionParticipantSummary[];
  type?: '1:1 Exchange' | 'Skill Circle';
  agenda?: string;
  completionSummary?: string;
  progressNotes?: SessionProgressNoteItem[];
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
  toUserId?: string;
  sessionId?: string;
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
  id?: string;
  name: string;
  avatarUrl: string;
  shortRole: string;
  major: string;
  year: string;
  university: string;
  bio: string;
  email: string;
  preferredMode: 'In-person & Hybrid' | 'In-person Only' | 'Online Only';
  publicDirectory?: boolean;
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
