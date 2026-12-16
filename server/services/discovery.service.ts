import mongoose from 'mongoose';
import { ConnectionModel } from '../models/Connection.model';
import { CourseOption, DayOfWeek, ProfileModel } from '../models/Profile.model';
import { SkillModel, SkillProficiency, SkillType } from '../models/Skill.model';
import { escapeRegex } from '../utils/validators';
import { formatPublicProfile } from './auth.service';
import { formatPublicSkill, PublicSkillDTO } from './skill.service';

export interface DiscoverStudentsFilter {
  q?: string;
  college?: string;
  course?: CourseOption;
  skill?: string;
  skillType?: SkillType;
  proficiency?: SkillProficiency;
  day?: DayOfWeek;
  sortBy?: 'rating' | 'sessions' | 'newest';
  limit?: number;
  page?: number;
}

export async function discoverStudents(viewerId: string, filters: DiscoverStudentsFilter) {
  const limit = filters.limit ?? 20;
  const page = filters.page ?? 1;
  const skip = (page - 1) * limit;

  let skillMatchedUserIds: mongoose.Types.ObjectId[] | null = null;

  if (filters.skill || filters.proficiency) {
    const skillQuery: Record<string, unknown> = {
      type: filters.skillType ?? 'teach',
    };
    if (filters.skill) {
      skillQuery.normalizedName = new RegExp(escapeRegex(filters.skill.trim().toLowerCase()), 'i');
    }
    if (filters.proficiency) {
      skillQuery.proficiency = filters.proficiency;
    }

    const matchingSkills = await SkillModel.find(skillQuery).select('user').lean();
    skillMatchedUserIds = matchingSkills
      .map((s) => s.user)
      .filter((id) => id.toString() !== viewerId);
    if (skillMatchedUserIds.length === 0) {
      return {
        students: [],
        pagination: { page, limit, total: 0, totalPages: 0 },
      };
    }
  }

  const profileQuery: Record<string, unknown> = {
    user: { $ne: new mongoose.Types.ObjectId(viewerId) },
    publicDirectory: true,
  };

  if (skillMatchedUserIds) {
    profileQuery.user = {
      $in: skillMatchedUserIds,
    };
  }

  if (filters.college) {
    profileQuery.college = new RegExp(`^${escapeRegex(filters.college.trim())}$`, 'i');
  }

  if (filters.course) {
    profileQuery.course = filters.course;
  }

  if (filters.day) {
    profileQuery.availability = {
      $elemMatch: {
        day: filters.day,
        $or: [{ morning: true }, { afternoon: true }, { evening: true }],
      },
    };
  }

  if (filters.q) {
    const safeRegex = new RegExp(escapeRegex(filters.q.trim()), 'i');
    const matchingSkillUsers = await SkillModel.find({
      $or: [{ name: safeRegex }, { category: safeRegex }],
    })
      .select('user')
      .lean();
    const skillUserIds = matchingSkillUsers.map((s) => s.user);

    profileQuery.$or = [
      { name: safeRegex },
      { college: safeRegex },
      { course: safeRegex },
      { bio: safeRegex },
      ...(skillUserIds.length > 0 ? [{ user: { $in: skillUserIds } }] : []),
    ];
  }

  const sortMap: Record<string, Record<string, 1 | -1>> = {
    rating: { averageRating: -1, sessionsCompleted: -1 },
    sessions: { sessionsCompleted: -1, averageRating: -1 },
    newest: { createdAt: -1 },
  };
  const sortOrder = sortMap[filters.sortBy ?? 'rating'] ?? sortMap.rating;

  const [total, profiles] = await Promise.all([
    ProfileModel.countDocuments(profileQuery),
    ProfileModel.find(profileQuery).sort(sortOrder).skip(skip).limit(limit),
  ]);

  const userIds = profiles.map((p) => p.user);
  const [skills, connections] = await Promise.all([
    SkillModel.find({ user: { $in: userIds } })
      .sort({ createdAt: -1 })
      .lean(),
    ConnectionModel.find({
      status: { $in: ['pending', 'accepted'] },
      $or: [
        { sender: viewerId, receiver: { $in: userIds } },
        { receiver: viewerId, sender: { $in: userIds } },
      ],
    }).lean(),
  ]);

  const skillsByUser = new Map<string, PublicSkillDTO[]>();
  for (const skill of skills) {
    const uid = skill.user.toString();
    const existing = skillsByUser.get(uid) ?? [];
    existing.push(formatPublicSkill(skill));
    skillsByUser.set(uid, existing);
  }

  const connectionByUser = new Map<string, { id: string; status: string; direction: string }>();
  for (const conn of connections) {
    const isSender = conn.sender.toString() === viewerId;
    const otherId = isSender ? conn.receiver.toString() : conn.sender.toString();
    connectionByUser.set(otherId, {
      id: conn._id.toString(),
      status: conn.status,
      direction: isSender ? 'outgoing' : 'incoming',
    });
  }

  const students = profiles.map((profile) => {
    const uid = profile.user.toString();
    const userSkills = skillsByUser.get(uid) ?? [];
    const teachSkills = userSkills.filter((s) => s.type === 'teach');
    const learnSkills = userSkills.filter((s) => s.type === 'learn');
    return {
      ...formatPublicProfile(profile),
      skills: {
        teach: teachSkills,
        learn: learnSkills,
      },
      connection: connectionByUser.get(uid) ?? null,
    };
  });

  return {
    students,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}
