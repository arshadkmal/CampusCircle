import mongoose from 'mongoose';
import { AppError } from '../middleware/error.middleware';
import { ConnectionModel } from '../models/Connection.model';
import { ProfileModel } from '../models/Profile.model';
import { ISession, SessionModel, SessionStatus, SessionType } from '../models/Session.model';
import { SkillCircleModel } from '../models/SkillCircle.model';
import { loadPublicProfileMap, PublicProfileSummary } from '../utils/profileHydrator';
import { isConfirmedMember } from './circle.service';

export interface CreateSessionInput {
  topic: string;
  agenda?: string;
  sessionType: SessionType;
  connectionId?: string;
  circleId?: string;
  scheduledDate: string;
  startTime: string;
  endTime: string;
  durationHours: number;
  location: string;
}

function serializeSession(
  session: ISession,
  profileMap: Map<string, PublicProfileSummary>,
) {
  return {
    id: session._id.toString(),
    sessionType: session.sessionType,
    circle: session.circle ?? null,
    connection: session.connection ?? null,
    organizer: profileMap.get(session.organizer.toString()) ?? { id: session.organizer.toString() },
    topic: session.topic,
    agenda: session.agenda,
    scheduledDate: session.scheduledDate,
    startTime: session.startTime,
    endTime: session.endTime,
    durationHours: session.durationHours,
    location: session.location,
    participants: session.participants.map(
      (p) => profileMap.get(p.toString()) ?? { id: p.toString() },
    ),
    status: session.status,
    progress: {
      completionSummary: session.progress?.completionSummary ?? '',
      skillsPracticed: session.progress?.skillsPracticed ?? [],
      completedAt: session.progress?.completedAt,
      notes: (session.progress?.notes ?? []).map((n) => ({
        id: n._id?.toString(),
        author: profileMap.get(n.author.toString()) ?? { id: n.author.toString() },
        summary: n.summary,
        skillsPracticed: n.skillsPracticed,
        recordedAt: n.recordedAt,
      })),
    },
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
  };
}

export async function createLearningSession(organizerId: string, input: CreateSessionInput) {
  let participants: mongoose.Types.ObjectId[] = [];
  let connectionObjectId: mongoose.Types.ObjectId | undefined;
  let circleObjectId: mongoose.Types.ObjectId | undefined;

  if (input.sessionType === 'connection') {
    const connection = await ConnectionModel.findById(input.connectionId);
    if (!connection) {
      throw new AppError(404, 'Associated connection not found.', 'NOT_FOUND');
    }
    if (connection.status !== 'accepted') {
      throw new AppError(
        400,
        'Learning sessions can only be scheduled with accepted connections.',
        'CONNECTION_NOT_ACCEPTED',
      );
    }

    const isParticipant =
      connection.sender.toString() === organizerId ||
      connection.receiver.toString() === organizerId;
    if (!isParticipant) {
      throw new AppError(
        403,
        'You are not a participant of the specified connection.',
        'FORBIDDEN',
      );
    }

    connectionObjectId = connection._id as mongoose.Types.ObjectId;
    participants = [connection.sender, connection.receiver];
  } else {
    const circle = await SkillCircleModel.findById(input.circleId);
    if (!circle) {
      throw new AppError(404, 'Associated Skill Circle not found.', 'NOT_FOUND');
    }
    if (!isConfirmedMember(circle, organizerId)) {
      throw new AppError(
        403,
        'Only confirmed members can schedule sessions for a Skill Circle.',
        'FORBIDDEN',
      );
    }
    if (circle.circleStatus === 'completed') {
      throw new AppError(
        400,
        'Cannot schedule new sessions for a completed Skill Circle.',
        'CIRCLE_COMPLETED',
      );
    }
    if (circle.members.length < 2) {
      throw new AppError(
        400,
        'At least 2 confirmed circle members are required to schedule a session.',
        'INSUFFICIENT_MEMBERS',
      );
    }

    circleObjectId = circle._id as mongoose.Types.ObjectId;
    participants = circle.members.map((m) => m.user);
  }

  const created = await SessionModel.create({
    sessionType: input.sessionType,
    connection: connectionObjectId,
    circle: circleObjectId,
    organizer: organizerId,
    topic: input.topic.trim(),
    agenda: input.agenda?.trim() ?? '',
    scheduledDate: new Date(input.scheduledDate),
    startTime: input.startTime.trim(),
    endTime: input.endTime.trim(),
    durationHours: input.durationHours,
    location: input.location.trim(),
    participants,
    status: 'scheduled',
  });

  return getSessionById(created._id.toString(), organizerId);
}

export async function listUserSessions(userId: string, status?: SessionStatus) {
  const query: Record<string, unknown> = { participants: userId };
  if (status) query.status = status;

  const sessions = await SessionModel.find(query)
    .populate('circle', 'title targetSkill circleStatus location')
    .sort({ scheduledDate: -1, createdAt: -1 });

  const profileMap = await loadPublicProfileMap(
    sessions.flatMap((s) => [
      s.organizer,
      ...s.participants,
      ...(s.progress?.notes ?? []).map((n) => n.author),
    ]),
  );

  return sessions.map((s) => serializeSession(s, profileMap));
}

export async function getSessionById(sessionId: string, userId: string) {
  const session = await SessionModel.findById(sessionId).populate(
    'circle',
    'title targetSkill circleStatus location',
  );

  if (!session) {
    throw new AppError(404, 'Learning session not found.', 'NOT_FOUND');
  }

  const isParticipant = session.participants.some((p) => p.toString() === userId);
  if (!isParticipant) {
    throw new AppError(403, 'You are not authorized to view this learning session.', 'FORBIDDEN');
  }

  const profileMap = await loadPublicProfileMap([
    session.organizer,
    ...session.participants,
    ...(session.progress?.notes ?? []).map((n) => n.author),
  ]);

  return serializeSession(session, profileMap);
}

export async function updateSessionStatus(
  sessionId: string,
  userId: string,
  nextStatus: 'confirmed' | 'completed' | 'cancelled',
  completionSummary?: string,
) {
  const session = await SessionModel.findById(sessionId);
  if (!session) {
    throw new AppError(404, 'Learning session not found.', 'NOT_FOUND');
  }

  const isParticipant = session.participants.some((p) => p.toString() === userId);
  if (!isParticipant) {
    throw new AppError(403, 'Only session participants can update session status.', 'FORBIDDEN');
  }

  if (session.status === 'completed' || session.status === 'cancelled') {
    throw new AppError(
      400,
      `Session is already ${session.status} and cannot be changed to ${nextStatus}.`,
      'INVALID_STATUS_TRANSITION',
    );
  }

  const wasCompleted = (session.status as SessionStatus) === 'completed';
  session.status = nextStatus;
  if (nextStatus === 'completed') {
    session.progress.completedAt = new Date();
    if (completionSummary?.trim()) {
      session.progress.completionSummary = completionSummary.trim();
    }
  }
  await session.save();

  if (nextStatus === 'completed' && !wasCompleted) {
    await ProfileModel.updateMany(
      { user: { $in: session.participants } },
      { $inc: { sessionsCompleted: 1 } },
    );
  }

  return getSessionById(sessionId, userId);
}

export async function recordSessionProgress(
  sessionId: string,
  userId: string,
  summary: string,
  skillsPracticed: string[],
) {
  const session = await SessionModel.findById(sessionId);
  if (!session) {
    throw new AppError(404, 'Learning session not found.', 'NOT_FOUND');
  }

  const isParticipant = session.participants.some((p) => p.toString() === userId);
  if (!isParticipant) {
    throw new AppError(403, 'Only session participants can record session progress.', 'FORBIDDEN');
  }

  if (session.status === 'cancelled') {
    throw new AppError(400, 'Cannot record progress on a cancelled session.', 'SESSION_CANCELLED');
  }

  const cleanedSkills = skillsPracticed.map((s) => s.trim()).filter(Boolean);
  session.progress.notes.push({
    author: new mongoose.Types.ObjectId(userId),
    summary: summary.trim(),
    skillsPracticed: cleanedSkills,
    recordedAt: new Date(),
  });
  session.progress.skillsPracticed = Array.from(
    new Set([...(session.progress.skillsPracticed ?? []), ...cleanedSkills]),
  );
  if (!session.progress.completionSummary) {
    session.progress.completionSummary = summary.trim();
  }
  await session.save();

  return getSessionById(sessionId, userId);
}
