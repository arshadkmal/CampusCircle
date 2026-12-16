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
import { IUser, UserModel } from '../models/User.model';

export interface RegisterStudentInput {
  name: string;
  email: string;
  password: string;
  college: string;
  course: CourseOption;
  academicYear: AcademicYearOption;
  bio?: string;
  profileImage?: string;
}

export interface AuthResponsePayload {
  token: string;
  tokenType: 'Bearer';
  expiresIn: string;
  student: Record<string, unknown>;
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
    // Roll back User if 1-to-1 Profile creation fails to prevent orphaned accounts
    await UserModel.deleteOne({ _id: createdUser._id });
    throw err;
  }

  const token = issueAccessToken(createdUser._id.toString(), createdUser.tokenVersion);
  return {
    token,
    tokenType: 'Bearer',
    expiresIn: env.jwtExpiresIn,
    student: formatPrivateStudent(createdUser, createdProfile),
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
