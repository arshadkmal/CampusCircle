import { AcademicYear, CourseName, MatchReasonItem, Proficiency } from '../types';

export interface ApiAvailabilitySlot {
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  morning: boolean;
  afternoon: boolean;
  evening: boolean;
}

export interface ApiStudentProfile {
  id: string;
  email?: string;
  name: string;
  college: string;
  course: CourseName;
  academicYear: AcademicYear;
  bio: string;
  availability: ApiAvailabilitySlot[];
  profileImage: string;
  preferredMode: 'In-person & Hybrid' | 'In-person Only' | 'Online Only';
  publicDirectory?: boolean;
  averageRating: number;
  ratingsCount: number;
  sessionsCompleted: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiSkill {
  _id?: string;
  id?: string;
  user?: string;
  name: string;
  normalizedName?: string;
  category: string;
  type: 'teach' | 'learn';
  proficiency: Proficiency;
  level?: Proficiency;
  description?: string;
  createdAt?: string;
}

export interface ApiPublicProfileSummary {
  id: string;
  name?: string;
  college?: string;
  course?: CourseName;
  academicYear?: AcademicYear;
  profileImage?: string;
  averageRating?: number;
}

export interface ApiConnectionSummary {
  id: string;
  status: 'pending' | 'accepted' | 'declined';
  direction: 'outgoing' | 'incoming';
}

export interface ApiDiscoveredStudent extends ApiStudentProfile {
  skills: {
    teach: ApiSkill[];
    learn: ApiSkill[];
  };
  connection: ApiConnectionSummary | null;
}

export interface ApiMatchRecommendation {
  studentId: string;
  score: number;
  isReciprocal: boolean;
  sameCollege: boolean;
  overlappingSlots: string[];
  matchedSkills: {
    theyTeachYouWant: Array<{
      skill: string;
      studentLevel: Proficiency;
      peerLevel: Proficiency;
    }>;
    youTeachTheyWant: Array<{
      skill: string;
      studentLevel: Proficiency;
      peerLevel: Proficiency;
    }>;
  };
  explanation: string;
  reasons: MatchReasonItem[];
}

export interface ApiMatchedStudentEntry {
  student: ApiDiscoveredStudent;
  match: ApiMatchRecommendation;
}

export interface ApiConnectionRecord {
  id: string;
  sender: ApiPublicProfileSummary;
  receiver: ApiPublicProfileSummary;
  status: 'pending' | 'accepted' | 'declined';
  note: string;
  respondedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiCircleMember {
  user: ApiPublicProfileSummary;
  role: 'owner' | 'member';
  joinedAt: string;
}

export interface ApiCircleInvitation {
  user: ApiPublicProfileSummary;
  invitedBy: ApiPublicProfileSummary;
  status: 'pending' | 'accepted' | 'declined';
  invitedAt: string;
  respondedAt?: string;
}

export interface ApiCircleNote {
  id?: string;
  author: ApiPublicProfileSummary;
  content: string;
  createdAt: string;
}

export interface ApiSkillCircle {
  id: string;
  title: string;
  targetSkill: string;
  learningGoal: string;
  description: string;
  college: string;
  focusSkills: string[];
  location: string;
  scheduleSummary: string;
  circleStatus: 'forming' | 'active' | 'completed';
  isPrivate: boolean;
  minMembers: number;
  maxMembers: number;
  confirmedCount: number;
  pendingInvitationsCount: number;
  isMember: boolean;
  hasPendingInvitation: boolean;
  owner: ApiPublicProfileSummary;
  members: ApiCircleMember[];
  invitations?: ApiCircleInvitation[];
  notes?: ApiCircleNote[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiSessionProgressNote {
  id?: string;
  author: ApiPublicProfileSummary;
  summary: string;
  skillsPracticed: string[];
  recordedAt: string;
}

export interface ApiSession {
  id: string;
  sessionType: 'circle' | 'connection';
  circleId: string | null;
  circle: {
    id: string;
    title: string;
    targetSkill: string;
    circleStatus: string;
    location: string;
  } | null;
  connectionId: string | null;
  organizer: ApiPublicProfileSummary;
  topic: string;
  agenda: string;
  scheduledDate: string;
  startTime: string;
  endTime: string;
  durationHours: number;
  location: string;
  participants: ApiPublicProfileSummary[];
  status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled';
  progress: {
    completionSummary: string;
    skillsPracticed: string[];
    completedAt?: string;
    notes: ApiSessionProgressNote[];
  };
  createdAt: string;
  updatedAt: string;
}

export interface ApiProgressMilestone {
  _id?: string;
  id?: string;
  label: string;
  done: boolean;
  completedAt?: string;
}

export interface ApiProgressTrack {
  _id?: string;
  id?: string;
  skillName: string;
  accent: 'primary' | 'secondary' | 'tertiary';
  milestones: ApiProgressMilestone[];
  percent: number;
  createdAt?: string;
}

export interface ApiProgressSummary {
  metrics: {
    sessionsCompleted: number;
    totalLearningHours: number;
    averagePeerRating: number;
    ratingsCount: number;
    activeTracksCount: number;
  };
  tracks: ApiProgressTrack[];
  recentCompletedSessions: Array<{
    _id: string;
    topic: string;
    scheduledDate: string;
    durationHours: number;
    sessionType: 'circle' | 'connection';
  }>;
}

export interface ApiFeedbackEntry {
  id: string;
  fromUser: ApiPublicProfileSummary;
  toUser: ApiPublicProfileSummary;
  session:
    | {
        _id?: string;
        id?: string;
        topic?: string;
        scheduledDate?: string;
        sessionType?: string;
      }
    | string;
  rating: number;
  comment: string;
  createdAt: string;
}
