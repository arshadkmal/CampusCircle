import { AppError } from '../middleware/error.middleware';
import { IAvailabilitySlot, IProfile, ProfileModel } from '../models/Profile.model';
import { SkillModel } from '../models/Skill.model';
import { UserModel } from '../models/User.model';
import { formatPrivateStudent, formatPublicProfile } from './auth.service';
import { formatPublicSkill } from './skill.service';

export interface ProfileUpdateInput {
  name?: string;
  college?: string;
  course?: IProfile['course'];
  academicYear?: IProfile['academicYear'];
  bio?: string;
  availability?: IAvailabilitySlot[];
  profileImage?: string;
  preferredMode?: IProfile['preferredMode'];
  publicDirectory?: boolean;
}

export function computeProfileCompletion(
  profile: Pick<IProfile, 'name' | 'college' | 'course' | 'bio' | 'availability'>,
  teachCount: number,
  learnCount: number,
): { percent: number; nextPrompt: string } {
  let score = 0;
  let nextPrompt = 'Profile complete — visible to all campus matches';

  if (profile.name && profile.college && profile.course) {
    score += 25;
  } else {
    nextPrompt = 'Complete your name, college, and course';
  }

  if (profile.bio && profile.bio.trim().length >= 30) {
    score += 20;
  } else if (score === 25) {
    nextPrompt = 'Add a short bio (30+ characters)';
  }

  if (teachCount > 0) {
    score += 20;
  } else {
    nextPrompt = 'Add at least one skill you can teach';
  }

  if (learnCount > 0) {
    score += 20;
  } else {
    nextPrompt = 'Add at least one skill you want to learn';
  }

  const activeDays = (profile.availability || []).filter(
    (slot) => slot.morning || slot.afternoon || slot.evening,
  ).length;
  if (activeDays >= 3) {
    score += 15;
  } else {
    nextPrompt = 'Set weekly availability for at least 3 days';
  }

  return { percent: Math.min(100, score), nextPrompt };
}

export async function getOwnProfile(userId: string) {
  const [user, profile, skills] = await Promise.all([
    UserModel.findById(userId),
    ProfileModel.findOne({ user: userId }),
    SkillModel.find({ user: userId }).sort({ createdAt: -1 }),
  ]);

  if (!user || !profile) {
    throw new AppError(404, 'Student profile not found.', 'NOT_FOUND');
  }

  const teachSkills = skills.filter((s) => s.type === 'teach');
  const learnSkills = skills.filter((s) => s.type === 'learn');
  const completion = computeProfileCompletion(profile, teachSkills.length, learnSkills.length);

  return {
    profile: formatPrivateStudent(user, profile),
    skills: {
      teach: teachSkills,
      learn: learnSkills,
    },
    completion,
  };
}

export async function updateOwnProfile(userId: string, updates: ProfileUpdateInput) {
  const profile = await ProfileModel.findOne({ user: userId });
  if (!profile) {
    throw new AppError(404, 'Student profile not found.', 'NOT_FOUND');
  }

  if (updates.name !== undefined) profile.name = updates.name;
  if (updates.college !== undefined) profile.college = updates.college;
  if (updates.course !== undefined) profile.course = updates.course;
  if (updates.academicYear !== undefined) profile.academicYear = updates.academicYear;
  if (updates.bio !== undefined) profile.bio = updates.bio;
  if (updates.availability !== undefined) profile.availability = updates.availability;
  if (updates.profileImage !== undefined) profile.profileImage = updates.profileImage;
  if (updates.preferredMode !== undefined) profile.preferredMode = updates.preferredMode;
  if (updates.publicDirectory !== undefined) profile.publicDirectory = updates.publicDirectory;

  await profile.save();
  return getOwnProfile(userId);
}

export async function getPublicStudentProfile(targetUserId: string, viewerId: string) {
  const [profile, skills] = await Promise.all([
    ProfileModel.findOne({ user: targetUserId }),
    SkillModel.find({ user: targetUserId }).sort({ createdAt: -1 }),
  ]);

  if (!profile) {
    throw new AppError(404, 'Student profile not found.', 'NOT_FOUND');
  }

  if (!profile.publicDirectory && targetUserId !== viewerId) {
    throw new AppError(403, 'This student profile is private.', 'PROFILE_PRIVATE');
  }

  if (targetUserId === viewerId) {
    const user = await UserModel.findById(targetUserId);
    if (!user) throw new AppError(404, 'Student account not found.', 'NOT_FOUND');
    return {
      profile: formatPrivateStudent(user, profile),
      skills: {
        teach: skills.filter((s) => s.type === 'teach').map(formatPublicSkill),
        learn: skills.filter((s) => s.type === 'learn').map(formatPublicSkill),
      },
    };
  }

  return {
    profile: formatPublicProfile(profile),
    skills: {
      teach: skills.filter((s) => s.type === 'teach').map(formatPublicSkill),
      learn: skills.filter((s) => s.type === 'learn').map(formatPublicSkill),
    },
  };
}
