import {
  FeedbackEntry,
  Proficiency,
  SkillCircle,
  SkillItem,
  SkillTrack,
  StudentPeer,
  UserProfile,
} from '../types';

export interface ProfileCompletionResult {
  percent: number;
  nextPrompt: string;
}

/**
 * Calculates profile completion percentage (0-100) and suggests the next actionable improvement.
 * Matches initial state of 85% when Mon-Thu are filled and Friday availability is empty.
 */
export function calculateProfileCompletion(
  profile: UserProfile,
  teachSkills: SkillItem[],
  learnSkills: SkillItem[],
): ProfileCompletionResult {
  let score = 0;
  let nextPrompt = 'Profile complete — visible to all campus matches';

  if (profile.name.trim() && profile.major.trim() && profile.university.trim()) {
    score += 25;
  } else {
    nextPrompt = 'Add your name, course, and college';
  }

  if (profile.bio.trim().length >= 30) {
    score += 20;
  } else if (score === 25) {
    nextPrompt = 'Write a short bio (30+ characters)';
  }

  if (teachSkills.length > 0) {
    score += 20;
  } else {
    nextPrompt = 'Add at least one skill you can teach';
  }

  if (learnSkills.length > 0) {
    score += 20;
  } else {
    nextPrompt = 'Add at least one skill you want to learn';
  }

  const fridaySlot = profile.availability.find((slot) => slot.day === 'Fri');
  const hasFridayAvailability = Boolean(
    fridaySlot && (fridaySlot.morning || fridaySlot.afternoon || fridaySlot.evening),
  );
  const activeDaysCount = profile.availability.filter(
    (slot) => slot.morning || slot.afternoon || slot.evening,
  ).length;

  if (hasFridayAvailability && activeDaysCount >= 3) {
    score += 15;
  } else if (!hasFridayAvailability) {
    nextPrompt = 'Add Friday availability to reach 100%';
  } else {
    nextPrompt = 'Add at least 3 days of availability to reach 100%';
  }

  return {
    percent: Math.min(100, score),
    nextPrompt,
  };
}

export interface PeerFilterOptions {
  query: string;
  skillFilter: string;
  levelFilter: Proficiency | 'All';
  dayFilter: string;
  courseFilter?: string;
  sortBy: 'match' | 'rating' | 'sessions';
}

export function filterAndSortPeers(
  peers: StudentPeer[],
  options: PeerFilterOptions,
): StudentPeer[] {
  const normalizedQuery = options.query.trim().toLowerCase();
  const normalizedSkill = options.skillFilter.trim().toLowerCase();
  const normalizedCourse = (options.courseFilter ?? 'All').trim().toLowerCase();

  const filtered = peers.filter((peer) => {
    if (normalizedQuery) {
      const searchable = [
        peer.name,
        peer.major,
        peer.year,
        peer.bio,
        ...peer.teaches.map((t) => t.name),
        ...peer.wants.map((w) => w.name),
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(normalizedQuery)) return false;
    }

    if (normalizedCourse && normalizedCourse !== 'all') {
      if (peer.major.trim().toLowerCase() !== normalizedCourse) return false;
    }

    if ((normalizedSkill && normalizedSkill !== 'all') || options.levelFilter !== 'All') {
      const matchesTeach = peer.teaches.some((t) => {
        const skillOk =
          !normalizedSkill ||
          normalizedSkill === 'all' ||
          t.name.toLowerCase().includes(normalizedSkill);
        const levelOk = options.levelFilter === 'All' || t.level === options.levelFilter;
        return skillOk && levelOk;
      });
      if (!matchesTeach) return false;
    }

    if (options.dayFilter && options.dayFilter !== 'All') {
      const hasDay = peer.availability.some((slot) =>
        slot.toLowerCase().startsWith(options.dayFilter.toLowerCase()),
      );
      if (!hasDay) return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    if (options.sortBy === 'rating') return b.rating - a.rating;
    if (options.sortBy === 'sessions') return b.sessionsCompleted - a.sessionsCompleted;
    return b.matchScore - a.matchScore;
  });
}

export function filterCircles(
  circles: SkillCircle[],
  query: string,
  statusFilter: 'All' | 'Active' | 'Forming' | 'Completed' | 'Joined',
): SkillCircle[] {
  const q = query.trim().toLowerCase();
  return circles.filter((circle) => {
    if (statusFilter === 'Active' && circle.status !== 'Active') return false;
    if (statusFilter === 'Forming' && circle.status !== 'Forming') return false;
    if (statusFilter === 'Completed' && circle.status !== 'Completed') return false;
    if (statusFilter === 'Joined' && !circle.joined) return false;

    if (q) {
      const haystack = [
        circle.name,
        circle.targetSkill ?? '',
        circle.goal,
        circle.location,
        ...circle.focusSkills,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });
}

export function calculateTrackPercent(milestones: SkillTrack['milestones']): number {
  if (milestones.length === 0) return 0;
  const doneCount = milestones.filter((m) => m.done).length;
  return Math.round((doneCount / milestones.length) * 100);
}

export function calculateAverageRating(entries: FeedbackEntry[], fallback = 0): number {
  const received = entries.filter((e) => e.direction === 'received');
  if (received.length === 0) return fallback;
  const total = received.reduce((sum, item) => sum + item.rating, 0);
  return Math.round((total / received.length) * 10) / 10;
}

export function computeCircleAfterMembershipToggle(
  circle: SkillCircle,
  userName: string,
  userAvatar?: string,
): SkillCircle {
  if (circle.joined) {
    const nextConfirmed = Math.max(1, circle.confirmedCount - 1);
    const nextMembers = circle.memberAvatars.filter(
      (m) => !m.name.toLowerCase().startsWith(userName.split(' ')[0].toLowerCase()),
    );
    return {
      ...circle,
      joined: false,
      confirmedCount: nextConfirmed,
      memberAvatars: nextMembers,
      status: nextConfirmed >= 3 ? 'Active' : 'Forming',
    };
  }

  const nextConfirmed = Math.min(circle.maxMembers, circle.confirmedCount + 1);
  const alreadyPresent = circle.memberAvatars.some(
    (m) => m.name.toLowerCase().startsWith(userName.split(' ')[0].toLowerCase()),
  );
  const nextMembers = alreadyPresent
    ? circle.memberAvatars
    : [...circle.memberAvatars, { name: userName, avatarUrl: userAvatar, role: 'Member' }];

  return {
    ...circle,
    joined: true,
    confirmedCount: nextConfirmed,
    memberAvatars: nextMembers,
    status: nextConfirmed >= 3 ? 'Active' : circle.status,
  };
}

export interface ValidationErrors {
  [field: string]: string;
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function validateLoginForm(email: string, password: string): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!email.trim()) {
    errors.email = 'Campus email is required.';
  } else if (!validateEmail(email)) {
    errors.email = 'Enter a valid college email address.';
  }
  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }
  return errors;
}

export function validateRegisterForm(input: {
  name: string;
  email: string;
  major: string;
  year: string;
  password: string;
  confirmPassword: string;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  if (input.name.trim().length < 2) {
    errors.name = 'Enter your full name (at least 2 characters).';
  }
  if (!input.email.trim()) {
    errors.email = 'College email is required.';
  } else if (!validateEmail(input.email)) {
    errors.email = 'Enter a valid email address (e.g., aarav.sharma@microtek.edu.in).';
  }
  if (input.major.trim().length < 2) {
    errors.major = 'Select your course (BCA, MCA, or BSc IT).';
  }
  if (!input.year.trim()) {
    errors.year = 'Select your academic year.';
  }
  if (input.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }
  if (input.confirmPassword !== input.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  return errors;
}

export function validateSkillForm(
  input: { name: string; category: string },
  existingSkills: SkillItem[],
  editingId?: string,
): ValidationErrors {
  const errors: ValidationErrors = {};
  const trimmedName = input.name.trim();
  if (trimmedName.length < 2) {
    errors.name = 'Skill name must be at least 2 characters.';
  } else {
    const duplicate = existingSkills.some(
      (item) =>
        item.id !== editingId && item.name.trim().toLowerCase() === trimmedName.toLowerCase(),
    );
    if (duplicate) {
      errors.name = `"${trimmedName}" is already in this list.`;
    }
  }
  if (!input.category.trim()) {
    errors.category = 'Select or enter a category.';
  }
  return errors;
}

export function validateCircleForm(input: {
  name: string;
  goal: string;
  maxMembers: number;
  location: string;
  focusSkillsRaw: string;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  if (input.name.trim().length < 3) {
    errors.name = 'Circle name must be at least 3 characters.';
  }
  if (input.goal.trim().length < 10) {
    errors.goal = 'Describe the circle goal (at least 10 characters).';
  }
  if (!Number.isFinite(input.maxMembers) || input.maxMembers < 3 || input.maxMembers > 6) {
    errors.maxMembers = 'Member limit must be between 3 and 6.';
  }
  if (input.location.trim().length < 2) {
    errors.location = 'Specify a campus room or online link.';
  }
  const skills = input.focusSkillsRaw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (skills.length === 0) {
    errors.focusSkillsRaw = 'Add at least one focus skill (comma-separated).';
  }
  return errors;
}

export function validateSessionForm(input: {
  title: string;
  partnerOrCircle: string;
  dateLabel: string;
  timeRange: string;
  location: string;
  durationHours: number;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  if (input.title.trim().length < 3) {
    errors.title = 'Session title must be at least 3 characters.';
  }
  if (!input.partnerOrCircle.trim()) {
    errors.partnerOrCircle = 'Select a student peer or Skill Circle.';
  }
  if (!input.dateLabel.trim()) {
    errors.dateLabel = 'Choose a session date.';
  }
  if (!input.timeRange.trim()) {
    errors.timeRange = 'Enter a session time range.';
  }
  if (input.location.trim().length < 2) {
    errors.location = 'Enter a meeting location.';
  }
  if (!Number.isFinite(input.durationHours) || input.durationHours < 0.25 || input.durationHours > 6) {
    errors.durationHours = 'Duration must be between 0.25 and 6 hours.';
  }
  return errors;
}

export function validateFeedbackForm(input: {
  sessionTitle: string;
  rating: number;
  comment: string;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!input.sessionTitle.trim()) {
    errors.sessionTitle = 'Select a completed session.';
  }
  if (input.rating < 1 || input.rating > 5) {
    errors.rating = 'Select a rating from 1 to 5 stars.';
  }
  if (input.comment.trim().length < 10) {
    errors.comment = 'Share constructive feedback (at least 10 characters).';
  }
  return errors;
}

export function validateProfileForm(input: {
  name: string;
  major: string;
  university: string;
  email: string;
  bio: string;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  if (input.name.trim().length < 2) {
    errors.name = 'Full name is required.';
  }
  if (input.major.trim().length < 2) {
    errors.major = 'Course is required.';
  }
  if (input.university.trim().length < 2) {
    errors.university = 'College name is required.';
  }
  if (!validateEmail(input.email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (input.bio.trim().length < 20) {
    errors.bio = 'Bio must be at least 20 characters so peers understand your goals.';
  }
  return errors;
}
