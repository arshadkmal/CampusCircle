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

/**
 * Parses either 24-hour ("16:00", "9:30") or 12-hour ("4:00 PM", "09:30 AM") time strings
 * into minutes since midnight [0..1439].
 */
export function parseTimeToMinutes(raw: string): number | null {
  const trimmed = raw.trim();
  const match12 = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(trimmed);
  if (match12) {
    let hours = Number(match12[1]);
    const minutes = Number(match12[2]);
    const period = match12[3].toUpperCase();
    if (hours < 1 || hours > 12 || minutes < 0 || minutes > 59) return null;
    if (period === 'AM') {
      hours = hours === 12 ? 0 : hours;
    } else {
      hours = hours === 12 ? 12 : hours + 12;
    }
    return hours * 60 + minutes;
  }

  const match24 = /^(\d{1,2}):(\d{2})$/.exec(trimmed);
  if (match24) {
    const hours = Number(match24[1]);
    const minutes = Number(match24[2]);
    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
    return hours * 60 + minutes;
  }

  return null;
}

export function validateSessionSchedule(
  scheduledDateRaw: string,
  startTimeRaw: string,
  endTimeRaw: string,
  now = new Date(),
): {
  scheduledDate: Date;
  startMinutes: number;
  endMinutes: number;
  computedDurationHours: number;
} {
  const parsedDate = new Date(scheduledDateRaw);
  if (Number.isNaN(parsedDate.getTime())) {
    throw new AppError(400, 'Provide a valid session date.', 'INVALID_DATE');
  }

  const startMinutes = parseTimeToMinutes(startTimeRaw);
  const endMinutes = parseTimeToMinutes(endTimeRaw);
  if (startMinutes === null || endMinutes === null) {
    throw new AppError(
      400,
      'Start and end times must use HH:MM (24-hour) or HH:MM AM/PM format.',
      'INVALID_TIME_FORMAT',
    );
  }

  if (endMinutes <= startMinutes) {
    throw new AppError(
      400,
      'End time must be strictly after start time.',
      'INVALID_TIME_RANGE',
    );
  }

  // Construct start timestamp using the scheduled calendar day (UTC date components) + startTime
  const year = parsedDate.getUTCFullYear();
  const month = parsedDate.getUTCMonth();
  const day = parsedDate.getUTCDate();
  const sessionStartUtc = new Date(
    Date.UTC(year, month, day, Math.floor(startMinutes / 60), startMinutes % 60, 0, 0),
  );

  // Reject clearly past dates (allow same-day scheduling if time hasn't passed in UTC-12..UTC+14
  // or strictly enforce date >= today when date-only string is given)
  const todayStartUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0),
  );
  const scheduledDayStartUtc = new Date(Date.UTC(year, month, day, 0, 0, 0, 0));

  if (scheduledDayStartUtc.getTime() < todayStartUtc.getTime()) {
    throw new AppError(
      400,
      'Learning sessions cannot be scheduled on a past date.',
      'PAST_DATE',
    );
  }

  if (
    scheduledDayStartUtc.getTime() === todayStartUtc.getTime() &&
    sessionStartUtc.getTime() < now.getTime() - 5 * 60 * 1000
  ) {
    throw new AppError(
      400,
      'Learning session start time must be in the future.',
      'PAST_DATE',
    );
  }

  const computedDurationHours = Math.round(((endMinutes - startMinutes) / 60) * 100) / 100;
  return {
    scheduledDate: scheduledDayStartUtc,
    startMinutes,
    endMinutes,
    computedDurationHours,
  };
}

function serializeSession(
  session: ISession,
  profileMap: Map<string, PublicProfileSummary>,
) {
  const circleObj =
    session.circle && typeof session.circle === 'object' && '_id' in session.circle
      ? (session.circle as unknown as {
          _id: mongoose.Types.ObjectId;
          title?: string;
          targetSkill?: string;
          circleStatus?: string;
          location?: string;
        })
      : null;

  return {
    id: session._id.toString(),
    sessionType: session.sessionType,
    circleId: circleObj ? circleObj._id.toString() : session.circle ? session.circle.toString() : null,
    circle: circleObj
      ? {
          id: circleObj._id.toString(),
          title: circleObj.title ?? '',
          targetSkill: circleObj.targetSkill ?? '',
          circleStatus: circleObj.circleStatus ?? '',
          location: circleObj.location ?? '',
        }
      : null,
    connectionId: session.connection ? session.connection.toString() : null,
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
  const schedule = validateSessionSchedule(input.scheduledDate, input.startTime, input.endTime);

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
    const minRequired = Math.max(3, circle.minMembers || 3);
    if (circle.circleStatus !== 'active' || circle.members.length < minRequired) {
      throw new AppError(
        400,
        `Skill Circle must be active with at least ${minRequired} confirmed members before scheduling sessions.`,
        'CIRCLE_NOT_ACTIVE',
      );
    }

    circleObjectId = circle._id as mongoose.Types.ObjectId;
    participants = circle.members.map((m) => m.user);
  }

  // Overlap conflict prevention across all participants on the same calendar date
  const dayStart = schedule.scheduledDate;
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000 - 1);
  const existingSameDay = await SessionModel.find({
    participants: { $in: participants },
    status: { $in: ['scheduled', 'confirmed'] },
    scheduledDate: { $gte: dayStart, $lte: dayEnd },
  }).lean();

  for (const existing of existingSameDay) {
    const exStart = parseTimeToMinutes(existing.startTime);
    const exEnd = parseTimeToMinutes(existing.endTime);
    if (exStart !== null && exEnd !== null) {
      if (schedule.startMinutes < exEnd && exStart < schedule.endMinutes) {
        throw new AppError(
          409,
          `Schedule conflict: a participant already has an overlapping session ("${existing.topic}" from ${existing.startTime} to ${existing.endTime}).`,
          'SESSION_CONFLICT',
        );
      }
    }
  }

  const finalDuration =
    Number.isFinite(input.durationHours) && input.durationHours >= 0.25 && input.durationHours <= 6
      ? input.durationHours
      : Math.min(6, Math.max(0.25, schedule.computedDurationHours));

  const created = await SessionModel.create({
    sessionType: input.sessionType,
    connection: connectionObjectId,
    circle: circleObjectId,
    organizer: organizerId,
    topic: input.topic.trim(),
    agenda: input.agenda?.trim() ?? '',
    scheduledDate: schedule.scheduledDate,
    startTime: input.startTime.trim(),
    endTime: input.endTime.trim(),
    durationHours: finalDuration,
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

/**
 * Idempotently recalculates and persists each participant's exact sessionsCompleted counter
 * from completed Session records in MongoDB. Because it writes the exact computed count ($set)
 * rather than blindly incrementing ($inc), repeated or concurrent executions can never drift
 * or double-increment student statistics.
 */
export async function recalculateParticipantCompletedSessions(
  participantIds: Array<string | mongoose.Types.ObjectId>,
): Promise<Map<string, number>> {
  const uniqueIds = Array.from(new Set(participantIds.map((id) => id.toString())));
  const countsMap = new Map<string, number>();
  if (uniqueIds.length === 0) return countsMap;

  const objectIds = uniqueIds.map((id) => new mongoose.Types.ObjectId(id));
  const aggregated = await SessionModel.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
    {
      $match: {
        status: 'completed',
        participants: { $in: objectIds },
      },
    },
    { $unwind: '$participants' },
    { $match: { participants: { $in: objectIds } } },
    {
      $group: {
        _id: '$participants',
        count: { $sum: 1 },
      },
    },
  ]);

  for (const id of uniqueIds) {
    countsMap.set(id, 0);
  }
  for (const row of aggregated) {
    countsMap.set(row._id.toString(), row.count);
  }

  await ProfileModel.bulkWrite(
    uniqueIds.map((id) => ({
      updateOne: {
        filter: { user: new mongoose.Types.ObjectId(id) },
        update: { $set: { sessionsCompleted: countsMap.get(id) ?? 0 } },
      },
    })),
  );

  return countsMap;
}

export async function updateSessionStatus(
  sessionId: string,
  userId: string,
  nextStatus: 'confirmed' | 'completed' | 'cancelled',
  completionSummary?: string,
) {
  const existing = await SessionModel.findById(sessionId);
  if (!existing) {
    throw new AppError(404, 'Learning session not found.', 'NOT_FOUND');
  }

  const isParticipant = existing.participants.some((p) => p.toString() === userId);
  if (!isParticipant) {
    throw new AppError(403, 'Only session participants can update session status.', 'FORBIDDEN');
  }

  if (existing.status === 'completed' || existing.status === 'cancelled') {
    throw new AppError(
      400,
      `Session is already ${existing.status} and cannot be changed to ${nextStatus}.`,
      'INVALID_STATUS_TRANSITION',
    );
  }

  const previousStatus = existing.status;
  const previousCompletedAt = existing.progress?.completedAt;
  const previousCompletionSummary = existing.progress?.completionSummary ?? '';

  const updateFields: Record<string, unknown> = { status: nextStatus };
  if (nextStatus === 'completed') {
    updateFields['progress.completedAt'] = new Date();
    if (completionSummary?.trim()) {
      updateFields['progress.completionSummary'] = completionSummary.trim();
    }
  }

  // Atomic state transition prevents double-processing under concurrent completion requests
  const updated = await SessionModel.findOneAndUpdate(
    {
      _id: sessionId,
      participants: userId,
      status: { $in: ['scheduled', 'confirmed'] },
    },
    { $set: updateFields },
    { returnDocument: 'after' },
  );

  if (!updated) {
    throw new AppError(
      409,
      'Session status was already updated by another participant.',
      'INVALID_STATUS_TRANSITION',
    );
  }

  if (nextStatus === 'completed') {
    try {
      await recalculateParticipantCompletedSessions(updated.participants);
    } catch (syncError) {
      // Compensating rollback so failed profile statistics updates never leave inconsistent state
      const rollbackSet: Record<string, unknown> = {
        status: previousStatus,
        'progress.completionSummary': previousCompletionSummary,
      };
      const rollbackUnset: Record<string, 1> = {};
      if (previousCompletedAt) {
        rollbackSet['progress.completedAt'] = previousCompletedAt;
      } else {
        rollbackUnset['progress.completedAt'] = 1;
      }

      await SessionModel.updateOne(
        { _id: updated._id, status: 'completed' },
        {
          $set: rollbackSet,
          ...(Object.keys(rollbackUnset).length > 0 ? { $unset: rollbackUnset } : {}),
        },
      ).catch(() => undefined);

      throw syncError;
    }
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
