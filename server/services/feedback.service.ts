import mongoose from 'mongoose';
import { AppError } from '../middleware/error.middleware';
import { FeedbackModel } from '../models/Feedback.model';
import { ProfileModel } from '../models/Profile.model';
import { SessionModel } from '../models/Session.model';
import { loadPublicProfileMap } from '../utils/profileHydrator';

export interface SubmitFeedbackInput {
  sessionId: string;
  toUserId: string;
  rating: number;
  comment: string;
}

async function recalculateRecipientRating(toUserId: string): Promise<void> {
  const stats = await FeedbackModel.aggregate<{ avgRating: number; count: number }>([
    { $match: { toUser: new mongoose.Types.ObjectId(toUserId) } },
    {
      $group: {
        _id: '$toUser',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    const rounded = Math.round(stats[0].avgRating * 10) / 10;
    await ProfileModel.findOneAndUpdate(
      { user: toUserId },
      {
        averageRating: rounded,
        ratingsCount: stats[0].count,
      },
    );
  }
}

export async function submitFeedback(fromUserId: string, input: SubmitFeedbackInput) {
  if (fromUserId === input.toUserId) {
    throw new AppError(400, 'You cannot submit feedback for yourself.', 'SELF_FEEDBACK');
  }

  const session = await SessionModel.findById(input.sessionId);
  if (!session) {
    throw new AppError(404, 'Learning session not found.', 'NOT_FOUND');
  }

  if (session.status !== 'completed') {
    throw new AppError(
      400,
      'Feedback can only be submitted after the learning session is marked completed.',
      'SESSION_NOT_COMPLETED',
    );
  }

  const participantIds = session.participants.map((p) => p.toString());
  if (!participantIds.includes(fromUserId)) {
    throw new AppError(
      403,
      'You must be a participant of this session to submit feedback.',
      'FORBIDDEN',
    );
  }

  if (!participantIds.includes(input.toUserId)) {
    throw new AppError(
      400,
      'The feedback recipient must also be a participant of this learning session.',
      'INVALID_RECIPIENT',
    );
  }

  const existing = await FeedbackModel.findOne({
    session: input.sessionId,
    fromUser: fromUserId,
    toUser: input.toUserId,
  }).lean();

  if (existing) {
    throw new AppError(
      409,
      'You have already submitted feedback for this student on this session.',
      'DUPLICATE_FEEDBACK',
    );
  }

  const created = await FeedbackModel.create({
    session: input.sessionId,
    fromUser: fromUserId,
    toUser: input.toUserId,
    rating: input.rating,
    comment: input.comment.trim(),
  });

  await recalculateRecipientRating(input.toUserId);

  const profileMap = await loadPublicProfileMap([fromUserId, input.toUserId]);
  return {
    id: created._id.toString(),
    fromUser: profileMap.get(fromUserId) ?? { id: fromUserId },
    toUser: profileMap.get(input.toUserId) ?? { id: input.toUserId },
    session: {
      id: session._id.toString(),
      topic: session.topic,
      scheduledDate: session.scheduledDate,
      sessionType: session.sessionType,
    },
    rating: created.rating,
    comment: created.comment,
    createdAt: created.createdAt,
  };
}

export async function listUserFeedback(
  userId: string,
  direction: 'all' | 'received' | 'given' = 'all',
) {
  const query: Record<string, unknown> =
    direction === 'received'
      ? { toUser: userId }
      : direction === 'given'
        ? { fromUser: userId }
        : { $or: [{ toUser: userId }, { fromUser: userId }] };

  const entries = await FeedbackModel.find(query)
    .populate('session', 'topic scheduledDate sessionType')
    .sort({ createdAt: -1 });

  const profileMap = await loadPublicProfileMap(
    entries.flatMap((e) => [e.fromUser, e.toUser]),
  );

  const serialized = entries.map((e) => ({
    id: e._id.toString(),
    fromUser: profileMap.get(e.fromUser.toString()) ?? { id: e.fromUser.toString() },
    toUser: profileMap.get(e.toUser.toString()) ?? { id: e.toUser.toString() },
    session: e.session,
    rating: e.rating,
    comment: e.comment,
    createdAt: e.createdAt,
  }));

  return {
    received: serialized.filter((e) => e.toUser.id === userId),
    given: serialized.filter((e) => e.fromUser.id === userId),
  };
}
