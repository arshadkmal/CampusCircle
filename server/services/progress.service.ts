import { AppError } from '../middleware/error.middleware';
import { FeedbackModel } from '../models/Feedback.model';
import { ProfileModel } from '../models/Profile.model';
import { SessionModel } from '../models/Session.model';

export function computeMilestonePercent(milestones: Array<{ done: boolean }>): number {
  if (milestones.length === 0) return 0;
  const completed = milestones.filter((m) => m.done).length;
  return Math.round((completed / milestones.length) * 100);
}

export async function getStudentProgressSummary(userId: string) {
  const [profile, completedSessions, receivedFeedbackCount] = await Promise.all([
    ProfileModel.findOne({ user: userId }).select(
      'averageRating ratingsCount sessionsCompleted progressTracks',
    ),
    SessionModel.find({ participants: userId, status: 'completed' })
      .select('topic scheduledDate durationHours sessionType progress')
      .sort({ 'progress.completedAt': -1, scheduledDate: -1 }),
    FeedbackModel.countDocuments({ toUser: userId }),
  ]);

  if (!profile) {
    throw new AppError(404, 'Student profile not found.', 'NOT_FOUND');
  }

  const totalLearningHours =
    Math.round(
      completedSessions.reduce((sum, session) => sum + (session.durationHours || 0), 0) * 100,
    ) / 100;

  return {
    metrics: {
      sessionsCompleted: completedSessions.length,
      totalLearningHours,
      averagePeerRating: profile.averageRating,
      ratingsCount: receivedFeedbackCount,
      activeTracksCount: profile.progressTracks.length,
    },
    tracks: profile.progressTracks,
    recentCompletedSessions: completedSessions.slice(0, 10),
  };
}

export async function createProgressTrack(
  userId: string,
  input: {
    skillName: string;
    accent?: 'primary' | 'secondary' | 'tertiary';
    milestones: string[];
  },
) {
  const profile = await ProfileModel.findOne({ user: userId });
  if (!profile) {
    throw new AppError(404, 'Student profile not found.', 'NOT_FOUND');
  }

  profile.progressTracks.push({
    skillName: input.skillName.trim(),
    accent: input.accent ?? 'tertiary',
    milestones: input.milestones.map((label) => ({
      label: label.trim(),
      done: false,
    })),
    percent: 0,
    createdAt: new Date(),
  });

  await profile.save();
  return profile.progressTracks[profile.progressTracks.length - 1];
}

export async function toggleTrackMilestone(
  userId: string,
  trackId: string,
  milestoneId: string,
  done: boolean,
) {
  const profile = await ProfileModel.findOne({ user: userId });
  if (!profile) {
    throw new AppError(404, 'Student profile not found.', 'NOT_FOUND');
  }

  const track = profile.progressTracks.find((t) => t._id?.toString() === trackId);
  if (!track) {
    throw new AppError(404, 'Progress track not found.', 'NOT_FOUND');
  }

  const milestone = track.milestones.find((m) => m._id?.toString() === milestoneId);
  if (!milestone) {
    throw new AppError(404, 'Milestone not found in this track.', 'NOT_FOUND');
  }

  milestone.done = done;
  milestone.completedAt = done ? new Date() : undefined;
  track.percent = computeMilestonePercent(track.milestones);
  await profile.save();

  return track;
}

export async function deleteProgressTrack(userId: string, trackId: string) {
  const profile = await ProfileModel.findOne({ user: userId });
  if (!profile) {
    throw new AppError(404, 'Student profile not found.', 'NOT_FOUND');
  }

  const before = profile.progressTracks.length;
  profile.progressTracks = profile.progressTracks.filter((t) => t._id?.toString() !== trackId);
  if (profile.progressTracks.length === before) {
    throw new AppError(404, 'Progress track not found.', 'NOT_FOUND');
  }

  await profile.save();
}
