import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from '../middleware/error.middleware';
import {
  AcademicYearOption,
  CourseOption,
  DEFAULT_AVAILABILITY,
  IProfile,
  ProfileModel,
} from '../models/Profile.model';
import { SkillModel, SkillProficiency, SkillType } from '../models/Skill.model';
import { IUser, UserModel } from '../models/User.model';

export interface InitialSkillRegistrationInput {
  name: string;
  category: string;
  type: SkillType;
  proficiency: SkillProficiency;
  description?: string;
}

export interface InitialSkillCreationFailure {
  name: string;
  category: string;
  type: SkillType;
  proficiency: SkillProficiency;
  description: string;
  reason: string;
}

export interface InitialSkillsRegistrationResult {
  created: Array<{
    id: string;
    name: string;
    category: string;
    type: SkillType;
    proficiency: SkillProficiency;
  }>;
  failed: InitialSkillCreationFailure[];
}

export interface RegisterStudentInput {
  name: string;
  email: string;
  password: string;
  college: string;
  course: CourseOption;
  academicYear: AcademicYearOption;
  bio?: string;
  profileImage?: string;
  initialSkills?: InitialSkillRegistrationInput[];
}

export interface AuthResponsePayload {
  token: string;
  tokenType: 'Bearer';
  expiresIn: string;
  student: Record<string, unknown>;
  initialSkillsResult?: InitialSkillsRegistrationResult;
}

export function formatPrivateStudent(user: IUser, profile: IProfile | null): Record<string, unknown> {
  return {
    id: user._id.toString(),
    email: user.email,
    name: profile?.name ?? '',
    college: profile?.college ?? 'Microtek College',
    course: profile?.course ?? 'BCA',
    academicYear: profile?.academicYear ?? '1st Year',
    bio: profile?.bio ?? '',
    availability: profile?.availability ?? [],
    profileImage: profile?.profileImage ?? '',
    preferredMode: profile?.preferredMode ?? 'In-person & Hybrid',
    publicDirectory: profile?.publicDirectory ?? true,
    averageRating: profile?.averageRating ?? 0,
    ratingsCount: profile?.ratingsCount ?? 0,
    sessionsCompleted: profile?.sessionsCompleted ?? 0,
    createdAt: user.createdAt,
    updatedAt: profile?.updatedAt ?? user.updatedAt,
  };
}

export function formatPublicProfile(
  profile: Pick<
    IProfile,
    | 'user'
    | 'name'
    | 'college'
    | 'course'
    | 'academicYear'
    | 'bio'
    | 'availability'
    | 'profileImage'
    | 'preferredMode'
    | 'averageRating'
    | 'ratingsCount'
    | 'sessionsCompleted'
  >,
): Record<string, unknown> {
  return {
    id: profile.user.toString(),
    name: profile.name,
    college: profile.college,
    course: profile.course,
    academicYear: profile.academicYear,
    bio: profile.bio,
    availability: profile.availability,
    profileImage: profile.profileImage,
    preferredMode: profile.preferredMode,
    averageRating: profile.averageRating,
    ratingsCount: profile.ratingsCount,
    sessionsCompleted: profile.sessionsCompleted,
  };
}

function issueAccessToken(userId: string, tokenVersion: number): string {
  const options: SignOptions = {
    algorithm: 'HS256',
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
    subject: userId,
  };
  return jwt.sign({ tv: tokenVersion }, env.jwtSecret, options);
}

/**
 * Saves optional starter skills submitted at registration without ever rolling back
 * or failing an already-created student account. Duplicate entries in the same
 * request are safely deduplicated; individual save errors are returned explicitly
 * so the client can inform the student and offer a safe idempotent retry.
 */
export async function saveInitialRegistrationSkills(
  userId: string,
  skills: InitialSkillRegistrationInput[],
): Promise<InitialSkillsRegistrationResult> {
  const created: InitialSkillsRegistrationResult['created'] = [];
  const failed: InitialSkillCreationFailure[] = [];
  const seenKeys = new Set<string>();

  for (const rawSkill of skills) {
    const name = rawSkill.name.trim();
    const category = rawSkill.category.trim();
    const description = rawSkill.description?.trim() || 'Added during registration.';
    const normalizedName = name.toLowerCase();
    const dedupeKey = `${rawSkill.type}:${normalizedName}`;

    if (!name || seenKeys.has(dedupeKey)) {
      continue;
    }
    seenKeys.add(dedupeKey);

    try {
      const existing = await SkillModel.findOne({
        user: userId,
        type: rawSkill.type,
        normalizedName,
      });

      if (existing) {
        created.push({
          id: existing._id.toString(),
          name: existing.name,
          category: existing.category,
          type: existing.type,
          proficiency: existing.proficiency,
        });
        continue;
      }

      const saved = await SkillModel.create({
        user: userId,
        name,
        normalizedName,
        category,
        type: rawSkill.type,
        proficiency: rawSkill.proficiency,
        description,
      });

      created.push({
        id: saved._id.toString(),
        name: saved.name,
        category: saved.category,
        type: saved.type,
        proficiency: saved.proficiency,
      });
    } catch (err) {
      // If a concurrent duplicate key occurred, treat it as already saved
      if (
        typeof err === 'object' &&
        err !== null &&
        'code' in err &&
        (err as { code?: number }).code === 11000
      ) {
        const recovered = await SkillModel.findOne({
          user: userId,
          type: rawSkill.type,
          normalizedName,
        });
        if (recovered) {
          created.push({
            id: recovered._id.toString(),
            name: recovered.name,
            category: recovered.category,
            type: recovered.type,
            proficiency: recovered.proficiency,
          });
          continue;
        }
      }

      const reason =
        err instanceof Error && err.message
          ? err.message
          : 'Could not save this starter skill right now.';
      failed.push({
        name,
        category,
        type: rawSkill.type,
        proficiency: rawSkill.proficiency,
        description,
        reason,
      });
    }
  }

  return { created, failed };
}

export async function registerStudent(input: RegisterStudentInput): Promise<AuthResponsePayload> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = await UserModel.findOne({ email: normalizedEmail }).lean();
  if (existing) {
    throw new AppError(409, 'A student account with this email already exists.', 'EMAIL_IN_USE');
  }

  const passwordHash = await bcrypt.hash(input.password, env.bcryptRounds);
  const createdUser = await UserModel.create({
    email: normalizedEmail,
    passwordHash,
    tokenVersion: 0,
    lastLoginAt: new Date(),
  });

  let createdProfile: IProfile;
  try {
    createdProfile = await ProfileModel.create({
      user: createdUser._id,
      name: input.name.trim(),
      college: input.college.trim() || 'Microtek College',
      course: input.course,
      academicYear: input.academicYear,
      bio: input.bio?.trim() ?? '',
      profileImage: input.profileImage?.trim() ?? '',
      availability: DEFAULT_AVAILABILITY.map((slot) => ({ ...slot })),
    });
  } catch (err) {
    // Compensating rollback: remove User if 1-to-1 Profile creation fails to prevent orphaned accounts
    await UserModel.deleteOne({ _id: createdUser._id }).catch(() => undefined);
    throw err;
  }

  const initialSkills = input.initialSkills ?? [];
  const initialSkillsResult =
    initialSkills.length > 0
      ? await saveInitialRegistrationSkills(createdUser._id.toString(), initialSkills)
      : { created: [], failed: [] };

  const token = issueAccessToken(createdUser._id.toString(), createdUser.tokenVersion);
  return {
    token,
    tokenType: 'Bearer',
    expiresIn: env.jwtExpiresIn,
    student: formatPrivateStudent(createdUser, createdProfile),
    initialSkillsResult,
  };
}

export async function loginStudent(
  email: string,
  password: string,
): Promise<AuthResponsePayload> {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await UserModel.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user || !user.passwordHash) {
    throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const profile = await ProfileModel.findOne({ user: user._id });
  const token = issueAccessToken(user._id.toString(), user.tokenVersion);

  return {
    token,
    tokenType: 'Bearer',
    expiresIn: env.jwtExpiresIn,
    student: formatPrivateStudent(user, profile),
  };
}

export async function logoutStudent(userId: string): Promise<void> {
  // Increment tokenVersion on Users so all previously issued JWTs are immediately rejected
  await UserModel.findByIdAndUpdate(userId, { $inc: { tokenVersion: 1 } });
}

export async function changeStudentPassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<{ token: string; tokenType: 'Bearer'; expiresIn: string }> {
  const user = await UserModel.findById(userId).select('+passwordHash');
  if (!user) {
    throw new AppError(404, 'Student account not found.', 'NOT_FOUND');
  }

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    throw new AppError(400, 'Current password is incorrect.', 'INVALID_PASSWORD');
  }

  user.passwordHash = await bcrypt.hash(newPassword, env.bcryptRounds);
  user.tokenVersion += 1;
  await user.save();

  const token = issueAccessToken(user._id.toString(), user.tokenVersion);
  return {
    token,
    tokenType: 'Bearer',
    expiresIn: env.jwtExpiresIn,
  };
}

export async function getAuthenticatedStudent(userId: string): Promise<Record<string, unknown>> {
  const [user, profile] = await Promise.all([
    UserModel.findById(userId),
    ProfileModel.findOne({ user: userId }),
  ]);
  if (!user) {
    throw new AppError(404, 'Student account not found.', 'NOT_FOUND');
  }
  return formatPrivateStudent(user, profile);
}
