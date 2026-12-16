import {
  ActivityItem,
  AvailabilitySlot,
  ConnectionStatus,
  FeedbackEntry,
  LearningSession,
  NotificationItem,
  SkillCircle,
  SkillItem,
  SkillTrack,
  StudentPeer,
  UserProfile,
} from '../types';
import {
  ApiAvailabilitySlot,
  ApiConnectionRecord,
  ApiDiscoveredStudent,
  ApiFeedbackEntry,
  ApiMatchedStudentEntry,
  ApiProgressTrack,
  ApiSession,
  ApiSkill,
  ApiSkillCircle,
  ApiStudentProfile,
} from './apiTypes';

const WEEKDAYS: AvailabilitySlot['day'][] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

export function normalizeAvailabilitySlots(slots?: ApiAvailabilitySlot[]): AvailabilitySlot[] {
  const byDay = new Map((slots ?? []).map((s) => [s.day, s]));
  return WEEKDAYS.map((day) => {
    const existing = byDay.get(day);
    return {
      day,
      morning: Boolean(existing?.morning),
      afternoon: Boolean(existing?.afternoon),
      evening: Boolean(existing?.evening),
    };
  });
}

export function formatAvailabilityLabels(slots?: ApiAvailabilitySlot[]): string[] {
  const labels: string[] = [];
  for (const slot of slots ?? []) {
    if (slot.morning) labels.push(`${slot.day} Morning`);
    if (slot.afternoon) labels.push(`${slot.day} Afternoon`);
    if (slot.evening) labels.push(`${slot.day} Evening`);
  }
  return labels;
}

export function formatRelativeDate(iso?: string): string {
  if (!iso) return 'Recently';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function adaptApiProfile(profile: ApiStudentProfile): UserProfile {
  return {
    id: profile.id,
    name: profile.name,
    avatarUrl: profile.profileImage || '',
    shortRole: `${profile.course} · ${profile.academicYear}`,
    major: profile.course,
    year: profile.academicYear,
    university: profile.college || 'Microtek College',
    bio: profile.bio || '',
    email: profile.email || '',
    preferredMode: profile.preferredMode || 'In-person & Hybrid',
    publicDirectory: profile.publicDirectory ?? true,
    availability: normalizeAvailabilitySlots(profile.availability),
  };
}

export function adaptApiSkill(skill: ApiSkill): SkillItem {
  return {
    id: skill._id || skill.id || '',
    name: skill.name,
    level: skill.proficiency,
    category: skill.category,
    description: skill.description || '',
  };
}

function mapConnectionStatus(
  conn?: { status: 'pending' | 'accepted' | 'declined'; direction: 'outgoing' | 'incoming' } | null,
): ConnectionStatus {
  if (!conn || conn.status === 'declined') return 'none';
  if (conn.status === 'accepted') return 'connected';
  return conn.direction === 'incoming' ? 'incoming' : 'sent';
}

export function adaptDiscoveredAndMatchedPeers(
  discovered: ApiDiscoveredStudent[],
  recommendations: ApiMatchedStudentEntry[],
  connections: ApiConnectionRecord[],
  currentUserId: string,
): StudentPeer[] {
  const recByStudentId = new Map(recommendations.map((r) => [r.student.id, r]));
  const connByPeerId = new Map<string, { record: ApiConnectionRecord; direction: 'incoming' | 'outgoing' }>();

  for (const conn of connections) {
    if (conn.status === 'declined') continue;
    const isSender = conn.sender.id === currentUserId;
    const otherId = isSender ? conn.receiver.id : conn.sender.id;
    if (otherId === currentUserId) continue;
    connByPeerId.set(otherId, {
      record: conn,
      direction: isSender ? 'outgoing' : 'incoming',
    });
  }

  const studentById = new Map<string, ApiDiscoveredStudent>();
  for (const s of discovered) {
    if (s.id === currentUserId) continue;
    studentById.set(s.id, s);
  }
  for (const r of recommendations) {
    if (r.student.id === currentUserId) continue;
    const existing = studentById.get(r.student.id);
    if (!existing) {
      studentById.set(r.student.id, r.student);
    } else {
      // Preserve non-empty skills if either source has them
      studentById.set(r.student.id, {
        ...existing,
        skills: {
          teach:
            existing.skills?.teach && existing.skills.teach.length > 0
              ? existing.skills.teach
              : r.student.skills?.teach ?? [],
          learn:
            existing.skills?.learn && existing.skills.learn.length > 0
              ? existing.skills.learn
              : r.student.skills?.learn ?? [],
        },
      });
    }
  }

  // Also ensure connected/pending peers (even if directory visibility changed) appear in Connections
  for (const [peerId, entry] of connByPeerId.entries()) {
    if (!studentById.has(peerId)) {
      const other = entry.direction === 'outgoing' ? entry.record.receiver : entry.record.sender;
      studentById.set(peerId, {
        id: peerId,
        name: other.name || 'Campus Student',
        college: other.college || 'Microtek College',
        course: other.course || 'BCA',
        academicYear: other.academicYear || '1st Year',
        bio: '',
        availability: [],
        profileImage: other.profileImage || '',
        preferredMode: 'In-person & Hybrid',
        averageRating: other.averageRating ?? 0,
        ratingsCount: 0,
        sessionsCompleted: 0,
        skills: { teach: [], learn: [] },
        connection: {
          id: entry.record.id,
          status: entry.record.status,
          direction: entry.direction,
        },
      });
    }
  }

  const peers: StudentPeer[] = [];
  for (const student of studentById.values()) {
    if (student.id === currentUserId) continue;
    const rec = recByStudentId.get(student.id);
    const connEntry = connByPeerId.get(student.id);
    const connMeta = connEntry
      ? {
          id: connEntry.record.id,
          status: connEntry.record.status,
          direction: connEntry.direction,
        }
      : student.connection;

    const teaches = (student.skills?.teach ?? []).map((s) => ({
      name: s.name,
      level: s.proficiency || s.level || 'Intermediate',
      category: s.category,
    }));
    const wants = (student.skills?.learn ?? []).map((s) => ({
      name: s.name,
      level: s.proficiency || s.level || 'Beginner',
      category: s.category,
    }));

    const matchedTheyTeachYouWant = rec?.match.matchedSkills?.theyTeachYouWant ?? [];
    const matchedYouTeachTheyWant = rec?.match.matchedSkills?.youTeachTheyWant ?? [];
    const firstLearnMatch = matchedTheyTeachYouWant[0];
    const firstTeachMatch = matchedYouTeachTheyWant[0];

    let matchReasonLead = 'Campus peer at ';
    let matchHighlightA = student.college || 'Microtek College';
    let matchReasonMid = ' studying ';
    let matchHighlightB = `${student.course} (${student.academicYear})`;

    if (firstLearnMatch && firstTeachMatch) {
      matchReasonLead = 'Reciprocal match: teaches ';
      matchHighlightA = `${firstLearnMatch.skill} (${firstLearnMatch.peerLevel})`;
      matchReasonMid = ' and wants to learn ';
      matchHighlightB = firstTeachMatch.skill;
    } else if (firstLearnMatch) {
      matchReasonLead = 'Can teach you ';
      matchHighlightA = `${firstLearnMatch.skill} (${firstLearnMatch.peerLevel})`;
      matchReasonMid = rec?.match.overlappingSlots.length ? ' with overlap on ' : ' at ';
      matchHighlightB = rec?.match.overlappingSlots[0] || student.college;
    } else if (firstTeachMatch) {
      matchReasonLead = 'Wants to learn ';
      matchHighlightA = firstTeachMatch.skill;
      matchReasonMid = ' from you at ';
      matchHighlightB = student.college;
    }

    const fallbackZeroExplanation =
      teaches.length === 0 && wants.length === 0
        ? 'No skill match yet — this student has not added teaching or learning skills.'
        : 'No direct skill overlap with your current teaching and learning list yet.';

    peers.push({
      id: student.id,
      name: student.name,
      avatarUrl: student.profileImage || '',
      major: student.course,
      year: student.academicYear,
      university: student.college,
      matchScore: rec?.match.score ?? 0,
      matchReasonLead,
      matchHighlightA,
      matchReasonMid,
      matchHighlightB,
      matchExplanation: rec?.match.explanation || fallbackZeroExplanation,
      matchReasons: rec?.match.reasons ?? [],
      matchedTheyTeachYouWant,
      matchedYouTeachTheyWant,
      isReciprocal: rec?.match.isReciprocal ?? false,
      overlappingSlots: rec?.match.overlappingSlots ?? [],
      teaches,
      wants,
      availability: formatAvailabilityLabels(student.availability),
      bio: student.bio || '',
      rating: student.averageRating ?? 0,
      sessionsCompleted: student.sessionsCompleted ?? 0,
      connectionStatus: mapConnectionStatus(connMeta),
      connectionId: connMeta?.id,
      incomingNote:
        connEntry?.direction === 'incoming' ? connEntry.record.note || undefined : undefined,
    });
  }

  return peers.sort(
    (a, b) =>
      b.matchScore - a.matchScore ||
      Number(Boolean(b.isReciprocal)) - Number(Boolean(a.isReciprocal)) ||
      (b.teaches.length + b.wants.length) - (a.teaches.length + a.wants.length) ||
      b.rating - a.rating,
  );
}

export function adaptApiCircle(circle: ApiSkillCircle, currentUserId: string): SkillCircle {
  const status: SkillCircle['status'] =
    circle.circleStatus === 'active'
      ? 'Active'
      : circle.circleStatus === 'completed'
        ? 'Completed'
        : 'Forming';

  const needed = Math.max(0, (circle.minMembers || 3) - circle.confirmedCount);
  const nextMeetingText =
    circle.scheduleSummary?.trim() ||
    (status === 'Forming'
      ? `Needs ${needed} more confirmed peer${needed === 1 ? '' : 's'} to activate`
      : status === 'Completed'
        ? 'Circle completed'
        : 'Ready to schedule sessions');

  return {
    id: circle.id,
    name: circle.title,
    targetSkill: circle.targetSkill,
    status,
    goal: circle.learningGoal,
    description: circle.description || circle.learningGoal,
    minMembers: circle.minMembers || 3,
    confirmedCount: circle.confirmedCount,
    maxMembers: circle.maxMembers,
    pendingInvites: circle.pendingInvitationsCount,
    nextMeeting: nextMeetingText,
    location: circle.location,
    focusSkills:
      circle.focusSkills && circle.focusSkills.length > 0
        ? circle.focusSkills
        : [circle.targetSkill],
    isPrivate: circle.isPrivate,
    ownerId: circle.owner?.id,
    isOwner: circle.owner?.id === currentUserId,
    hasPendingInvitation: circle.hasPendingInvitation,
    memberAvatars: circle.members.map((m) => ({
      id: m.user.id,
      name: m.user.name || 'Student',
      avatarUrl: m.user.profileImage || '',
      role: m.role === 'owner' ? 'Circle Owner' : 'Member',
    })),
    invitations: (circle.invitations ?? []).map((inv) => ({
      userId: inv.user.id,
      userName: inv.user.name || 'Student',
      userCourse: inv.user.course,
      userAvatarUrl: inv.user.profileImage || '',
      invitedByName: inv.invitedBy.name || 'Member',
      status: inv.status,
      invitedAt: formatRelativeDate(inv.invitedAt),
    })),
    joined: circle.isMember,
    notes: (circle.notes ?? []).map((n, idx) => ({
      id: n.id || `note-${idx}`,
      authorName: n.author?.name || 'Member',
      timestamp: formatRelativeDate(n.createdAt),
      content: n.content,
    })),
  };
}

export function adaptApiSession(
  session: ApiSession,
  currentUserId: string,
  givenFeedbackSessionIds: Set<string>,
): LearningSession {
  const status: LearningSession['status'] =
    session.status === 'confirmed'
      ? 'Confirmed'
      : session.status === 'completed'
        ? 'Completed'
        : session.status === 'cancelled'
          ? 'Cancelled'
          : 'Pending';

  const otherParticipants = session.participants.filter((p) => p.id !== currentUserId);
  const partnerOrCircle =
    session.sessionType === 'circle'
      ? session.circle?.title || 'Skill Circle'
      : otherParticipants[0]?.name || 'Campus Peer';

  const contextLabel =
    session.sessionType === 'circle'
      ? `${partnerOrCircle} · Skill Circle · ${session.location}`
      : `1:1 Exchange with ${partnerOrCircle} · ${session.location}`;

  return {
    id: session.id,
    title: session.topic,
    status,
    backendStatus: session.status,
    dateLabel: formatRelativeDate(session.scheduledDate),
    scheduledDateIso: session.scheduledDate,
    startTime: session.startTime,
    endTime: session.endTime,
    timeRange: `${session.startTime} – ${session.endTime}`,
    contextLabel,
    location: session.location,
    durationHours: session.durationHours,
    partnerOrCircle,
    circleId: session.circleId,
    connectionId: session.connectionId,
    participants: session.participants.map((p) => ({
      id: p.id,
      name: p.name || 'Student',
      course: p.course,
      academicYear: p.academicYear,
      avatarUrl: p.profileImage || '',
    })),
    type: session.sessionType === 'circle' ? 'Skill Circle' : '1:1 Exchange',
    agenda: session.agenda,
    completionSummary: session.progress?.completionSummary || '',
    progressNotes: (session.progress?.notes ?? []).map((n, idx) => ({
      id: n.id || `pn-${idx}`,
      authorName: n.author?.name || 'Participant',
      summary: n.summary,
      skillsPracticed: n.skillsPracticed ?? [],
      recordedAt: formatRelativeDate(n.recordedAt),
    })),
    feedbackSubmitted: givenFeedbackSessionIds.has(session.id),
  };
}

export function adaptApiProgressTrack(track: ApiProgressTrack): SkillTrack {
  return {
    id: track._id || track.id || '',
    name: track.skillName,
    percent: track.percent,
    accent: track.accent || 'tertiary',
    milestones: (track.milestones ?? []).map((m) => ({
      id: m._id || m.id || '',
      label: m.label,
      done: Boolean(m.done),
    })),
  };
}

export function adaptApiFeedback(
  entry: ApiFeedbackEntry,
  direction: 'received' | 'given',
): FeedbackEntry {
  const sessionObj = typeof entry.session === 'object' && entry.session !== null ? entry.session : null;
  const sessionId = sessionObj ? sessionObj._id || sessionObj.id : String(entry.session || '');
  const sessionTitle = sessionObj?.topic || 'Completed Learning Session';

  return {
    id: entry.id,
    fromName:
      direction === 'received'
        ? entry.fromUser?.name || 'Campus Peer'
        : entry.toUser?.name || 'Campus Peer',
    fromRole:
      direction === 'received'
        ? `${entry.fromUser?.course || 'Student'} · ${entry.fromUser?.academicYear || ''}`.replace(/\s·\s$/, '')
        : `Feedback to ${entry.toUser?.name || 'Campus Peer'}`,
    toUserId: entry.toUser?.id,
    sessionId,
    sessionTitle,
    rating: entry.rating,
    comment: entry.comment,
    date: formatRelativeDate(entry.createdAt),
    direction,
  };
}

/**
 * Derives authentic real-time dashboard activity and notifications strictly from live MongoDB records
 * (zero fabricated placeholder entries).
 */
export function deriveLiveActivitiesAndNotifications(params: {
  connections: ApiConnectionRecord[];
  circles: SkillCircle[];
  sessions: LearningSession[];
  feedbackEntries: FeedbackEntry[];
  currentUserId: string;
}): { activities: ActivityItem[]; notifications: NotificationItem[] } {
  const activities: ActivityItem[] = [];
  const notifications: NotificationItem[] = [];

  for (const conn of params.connections) {
    const isIncoming = conn.receiver.id === params.currentUserId;
    const otherName = isIncoming ? conn.sender.name || 'A peer' : conn.receiver.name || 'A peer';
    if (conn.status === 'pending' && isIncoming) {
      notifications.push({
        id: `notif-conn-${conn.id}`,
        text: `${otherName} sent you a skill exchange request`,
        time: formatRelativeDate(conn.createdAt),
        unread: true,
        targetTab: 'connections',
      });
      activities.push({
        id: `act-conn-${conn.id}`,
        icon: 'person_add',
        accent: 'primary',
        text: `Incoming connection request from ${otherName}`,
        timestamp: formatRelativeDate(conn.createdAt),
      });
    } else if (conn.status === 'accepted') {
      activities.push({
        id: `act-conn-acc-${conn.id}`,
        icon: 'check_circle',
        accent: 'tertiary',
        text: `Connected with ${otherName}`,
        timestamp: formatRelativeDate(conn.respondedAt || conn.updatedAt),
      });
    }
  }

  for (const circle of params.circles) {
    if (circle.hasPendingInvitation) {
      notifications.push({
        id: `notif-circle-${circle.id}`,
        text: `You have a pending invitation to join "${circle.name}"`,
        time: 'Pending',
        unread: true,
        targetTab: 'circles',
      });
    }
    if (circle.joined) {
      activities.push({
        id: `act-circle-${circle.id}`,
        icon: 'groups',
        accent: 'secondary',
        text: `${circle.name} (${circle.status} · ${circle.confirmedCount}/${circle.maxMembers} members)`,
        timestamp: circle.nextMeeting,
      });
    }
  }

  for (const session of params.sessions.slice(0, 5)) {
    if (session.status === 'Completed') {
      activities.push({
        id: `act-sess-done-${session.id}`,
        icon: 'check_circle',
        accent: 'tertiary',
        text: `Completed "${session.title}" (+${session.durationHours}h)`,
        timestamp: session.dateLabel,
      });
      if (!session.feedbackSubmitted) {
        notifications.push({
          id: `notif-fb-${session.id}`,
          text: `Leave peer feedback for "${session.title}"`,
          time: session.dateLabel,
          unread: true,
          targetTab: 'feedback',
        });
      }
    } else if (session.status !== 'Cancelled') {
      activities.push({
        id: `act-sess-up-${session.id}`,
        icon: 'calendar_today',
        accent: 'primary',
        text: `Scheduled "${session.title}" with ${session.partnerOrCircle}`,
        timestamp: session.dateLabel,
      });
    }
  }

  for (const fb of params.feedbackEntries.filter((f) => f.direction === 'received').slice(0, 3)) {
    activities.push({
      id: `act-fb-${fb.id}`,
      icon: 'star',
      accent: 'primary',
      text: `Received ${fb.rating.toFixed(1)}/5 rating from ${fb.fromName} on ${fb.sessionTitle}`,
      timestamp: fb.date,
    });
  }

  return {
    activities: activities.slice(0, 8),
    notifications: notifications.slice(0, 8),
  };
}
