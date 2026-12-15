import mongoose from 'mongoose';
import { ProfileModel } from '../models/Profile.model';

export interface PublicProfileSummary {
  id: string;
  name: string;
  college: string;
  course: string;
  academicYear: string;
  profileImage: string;
  averageRating: number;
  sessionsCompleted: number;
}

/**
 * Fetches public student summaries from the Profiles collection in a single batched query,
 * avoiding duplicating name/course/avatar fields across Connections, SkillCircles, Sessions, or Feedback.
 */
export async function loadPublicProfileMap(
  userIds: Array<string | mongoose.Types.ObjectId>,
): Promise<Map<string, PublicProfileSummary>> {
  const uniqueIds = Array.from(new Set(userIds.map((id) => id.toString()))).filter((id) =>
    mongoose.Types.ObjectId.isValid(id),
  );
  if (uniqueIds.length === 0) return new Map();

  const profiles = await ProfileModel.find({ user: { $in: uniqueIds } })
    .select('user name college course academicYear profileImage averageRating sessionsCompleted')
    .lean();

  const map = new Map<string, PublicProfileSummary>();
  for (const p of profiles) {
    map.set(p.user.toString(), {
      id: p.user.toString(),
      name: p.name,
      college: p.college,
      course: p.course,
      academicYear: p.academicYear,
      profileImage: p.profileImage,
      averageRating: p.averageRating,
      sessionsCompleted: p.sessionsCompleted,
    });
  }
  return map;
}
