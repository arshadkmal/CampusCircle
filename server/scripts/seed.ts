import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/database';
import { env } from '../config/env';
import {
  buildConnectionPairKey,
  ConnectionModel,
  FeedbackModel,
  ProfileModel,
  SessionModel,
  SkillCircleModel,
  SkillModel,
  UserModel,
} from '../models';

export const PRODUCTION_SEED_CONFIRMATION_TOKEN = 'I_UNDERSTAND_PRODUCTION_SEED';

export type SeedGuardResult =
  | { allowed: true; demoPassword: string }
  | { allowed: false; code: 'PRODUCTION_BLOCKED' | 'MISSING_PASSWORD' | 'WEAK_PASSWORD'; reason: string };

/**
 * Validates security preconditions before running the CampusCircle database seed script:
 * 1. Prohibits production execution unless explicit intentional opt-in flags are both set.
 * 2. Requires an explicit strong SEED_DEMO_PASSWORD environment variable (no hardcoded fallback).
 * 3. Never echoes or returns credentials in error reasons.
 */
export function validateSeedExecutionGuard(
  envVars: Record<string, string | undefined> = process.env,
): SeedGuardResult {
  const nodeEnv = (envVars.NODE_ENV || 'development').trim().toLowerCase();
  if (nodeEnv === 'production') {
    const allowProd = (envVars.ALLOW_PRODUCTION_SEED || '').trim() === 'true';
    const confirmProd =
      (envVars.CONFIRM_PRODUCTION_SEED || '').trim() === PRODUCTION_SEED_CONFIRMATION_TOKEN;
    if (!allowProd || !confirmProd) {
      return {
        allowed: false,
        code: 'PRODUCTION_BLOCKED',
        reason:
          'Seed aborted: seeding is blocked when NODE_ENV=production. Only run against non-production databases or provide explicit ALLOW_PRODUCTION_SEED=true and CONFIRM_PRODUCTION_SEED confirmation.',
      };
    }
  }

  const rawPassword = (envVars.SEED_DEMO_PASSWORD || '').trim();
  if (!rawPassword) {
    return {
      allowed: false,
      code: 'MISSING_PASSWORD',
      reason:
        'Seed aborted: SEED_DEMO_PASSWORD environment variable is required. Hardcoded default passwords are prohibited.',
    };
  }

  const hasMinLen = rawPassword.length >= 12;
  const hasUpper = /[A-Z]/.test(rawPassword);
  const hasLower = /[a-z]/.test(rawPassword);
  const hasDigit = /\d/.test(rawPassword);
  const hasSymbol = /[^A-Za-z0-9]/.test(rawPassword);
  if (!hasMinLen || !hasUpper || !hasLower || !hasDigit || !hasSymbol) {
    return {
      allowed: false,
      code: 'WEAK_PASSWORD',
      reason:
        'Seed aborted: SEED_DEMO_PASSWORD must be at least 12 characters and include uppercase, lowercase, number, and symbol characters.',
    };
  }

  return { allowed: true, demoPassword: rawPassword };
}

/**
 * Checks all 7 CampusCircle collections so an existing database is never accidentally overwritten.
 */
export async function checkDatabaseEmptyForSeed(): Promise<{
  isEmpty: boolean;
  nonEmptyCollections: Array<{ collection: string; count: number }>;
}> {
  const checks = await Promise.all([
    UserModel.countDocuments().then((count) => ({ collection: 'users', count })),
    ProfileModel.countDocuments().then((count) => ({ collection: 'profiles', count })),
    SkillModel.countDocuments().then((count) => ({ collection: 'skills', count })),
    ConnectionModel.countDocuments().then((count) => ({ collection: 'connections', count })),
    SkillCircleModel.countDocuments().then((count) => ({ collection: 'skillcircles', count })),
    SessionModel.countDocuments().then((count) => ({ collection: 'sessions', count })),
    FeedbackModel.countDocuments().then((count) => ({ collection: 'feedback', count })),
  ]);

  const nonEmptyCollections = checks.filter((item) => item.count > 0);
  return {
    isEmpty: nonEmptyCollections.length === 0,
    nonEmptyCollections,
  };
}

/**
 * Seeds Microtek College BCA, MCA, and BSc IT sample records across all 7 ER collections
 * in MongoDB: Users, Profiles, Skills, Connections, SkillCircles, Sessions, Feedback.
 *
 * Security & Safety Safeguards:
 * - Blocked in NODE_ENV=production unless explicit double confirmation is provided.
 * - Requires explicit strong SEED_DEMO_PASSWORD via environment variable (no hardcoded fallback).
 * - Aborts safely without modifying data if ANY of the 7 collections already contains records.
 * - Never prints credentials or MONGODB_URI to logs.
 */
export async function seedDatabase(): Promise<void> {
  const guard = validateSeedExecutionGuard(process.env);
  if (!guard.allowed) {
    console.error(guard.reason);
    process.exit(1);
  }

  const connected = await connectDatabase();
  if (!connected) {
    console.error('Seed aborted: set MONGODB_URI to your target MongoDB connection string first.');
    process.exit(1);
  }

  const dbCheck = await checkDatabaseEmptyForSeed();
  if (!dbCheck.isEmpty) {
    const summary = dbCheck.nonEmptyCollections
      .map((item) => `${item.collection}=${item.count}`)
      .join(', ');
    console.log(
      `Seed aborted to prevent overwriting existing data. Non-empty collections detected: ${summary}.`,
    );
    await disconnectDatabase();
    return;
  }

  const passwordHash = await bcrypt.hash(guard.demoPassword, env.bcryptRounds);

  // 1. Users (Auth identity only — zero profile duplication)
  const [aaravUser, ananyaUser, rohanUser, priyaUser, vikramUser] = await UserModel.create([
    { email: 'aarav.sharma@microtek.edu.in', passwordHash },
    { email: 'ananya.verma@microtek.edu.in', passwordHash },
    { email: 'rohan.gupta@microtek.edu.in', passwordHash },
    { email: 'priya.singh@microtek.edu.in', passwordHash },
    { email: 'vikram.mishra@microtek.edu.in', passwordHash },
  ]);

  // 2. Profiles (1-to-1 with Users — academic info, bio, availability, tracks)
  await ProfileModel.create([
    {
      user: aaravUser._id,
      name: 'Aarav Sharma',
      college: 'Microtek College',
      course: 'BCA',
      academicYear: '2nd Year',
      bio: 'BCA 2nd Year student at Microtek College focused on Python backend development and SQL databases.',
      profileImage: '/src/assets/images/avatar_aarav_sharma_1797356334744.jpg',
      availability: [
        { day: 'Mon', morning: false, afternoon: true, evening: true },
        { day: 'Tue', morning: true, afternoon: true, evening: false },
        { day: 'Wed', morning: false, afternoon: true, evening: false },
        { day: 'Thu', morning: false, afternoon: true, evening: true },
        { day: 'Fri', morning: false, afternoon: false, evening: false },
      ],
      averageRating: 5.0,
      ratingsCount: 1,
      sessionsCompleted: 1,
      progressTracks: [
        {
          skillName: 'React Fundamentals',
          accent: 'tertiary',
          milestones: [
            { label: 'JSX & Props Composition', done: true, completedAt: new Date() },
            { label: 'useState & Controlled Forms', done: true, completedAt: new Date() },
            { label: 'Custom Hooks & Context', done: false },
          ],
          percent: 67,
        },
      ],
    },
    {
      user: ananyaUser._id,
      name: 'Ananya Verma',
      college: 'Microtek College',
      course: 'MCA',
      academicYear: '2nd Year',
      bio: 'MCA 2nd Year student leading React & TypeScript builds for Microtek College coding clubs.',
      profileImage: '/src/assets/images/avatar_ananya_verma_1797356334952.jpg',
      availability: [
        { day: 'Tue', morning: false, afternoon: true, evening: false },
        { day: 'Thu', morning: false, afternoon: true, evening: true },
      ],
      averageRating: 5.0,
      ratingsCount: 1,
      sessionsCompleted: 1,
    },
    {
      user: rohanUser._id,
      name: 'Rohan Gupta',
      college: 'Microtek College',
      course: 'BSc IT',
      academicYear: '3rd Year',
      bio: 'Final-year BSc IT student specializing in Figma design systems and responsive web UI.',
      profileImage: '/src/assets/images/avatar_rohan_gupta_1797356336133.jpg',
      availability: [
        { day: 'Mon', morning: false, afternoon: true, evening: false },
        { day: 'Thu', morning: false, afternoon: true, evening: false },
      ],
      averageRating: 4.8,
      ratingsCount: 0,
      sessionsCompleted: 0,
    },
    {
      user: priyaUser._id,
      name: 'Priya Singh',
      college: 'Microtek College',
      course: 'BCA',
      academicYear: '3rd Year',
      bio: 'BCA 3rd Year seminar coordinator coaching technical viva presentations and Java OOP.',
      profileImage: '/src/assets/images/avatar_priya_singh_1797356336445.jpg',
      availability: [
        { day: 'Wed', morning: false, afternoon: true, evening: false },
        { day: 'Fri', morning: false, afternoon: true, evening: false },
      ],
      averageRating: 5.0,
      ratingsCount: 0,
      sessionsCompleted: 0,
    },
    {
      user: vikramUser._id,
      name: 'Vikram Mishra',
      college: 'Microtek College',
      course: 'MCA',
      academicYear: '1st Year',
      bio: 'MCA 1st Year full-stack developer building Node.js APIs and sharpening SQL indexing.',
      profileImage: '/src/assets/images/avatar_vikram_mishra_1797356338544.jpg',
      availability: [
        { day: 'Mon', morning: false, afternoon: false, evening: true },
        { day: 'Tue', morning: true, afternoon: false, evening: false },
      ],
      averageRating: 4.9,
      ratingsCount: 0,
      sessionsCompleted: 0,
    },
  ]);

  // 3. Skills (Many-to-1 with Users)
  await SkillModel.create([
    { user: aaravUser._id, name: 'Python', category: 'Programming', type: 'teach', proficiency: 'Advanced' },
    { user: aaravUser._id, name: 'SQL', category: 'Data & Databases', type: 'teach', proficiency: 'Intermediate' },
    { user: aaravUser._id, name: 'React', category: 'Frontend', type: 'learn', proficiency: 'Beginner' },
    { user: aaravUser._id, name: 'Figma', category: 'Design', type: 'learn', proficiency: 'Beginner' },
    { user: ananyaUser._id, name: 'React', category: 'Frontend', type: 'teach', proficiency: 'Advanced' },
    { user: ananyaUser._id, name: 'SQL', category: 'Data & Databases', type: 'learn', proficiency: 'Beginner' },
    { user: rohanUser._id, name: 'Figma', category: 'Design', type: 'teach', proficiency: 'Advanced' },
    { user: rohanUser._id, name: 'Python', category: 'Programming', type: 'learn', proficiency: 'Beginner' },
    { user: priyaUser._id, name: 'Public Speaking', category: 'Communication', type: 'teach', proficiency: 'Advanced' },
    { user: priyaUser._id, name: 'Python', category: 'Programming', type: 'learn', proficiency: 'Intermediate' },
    { user: vikramUser._id, name: 'Node.js', category: 'Backend', type: 'teach', proficiency: 'Advanced' },
    { user: vikramUser._id, name: 'SQL', category: 'Data & Databases', type: 'learn', proficiency: 'Intermediate' },
  ]);

  // 4. Connections (Sender -> Receiver)
  const aaravAnanyaConn = await ConnectionModel.create({
    sender: aaravUser._id,
    receiver: ananyaUser._id,
    pairKey: buildConnectionPairKey(aaravUser._id.toString(), ananyaUser._id.toString()),
    status: 'accepted',
    note: 'Would love to trade SQL query tuning for React hooks mentoring!',
    respondedAt: new Date(),
  });

  await ConnectionModel.create({
    sender: vikramUser._id,
    receiver: aaravUser._id,
    pairKey: buildConnectionPairKey(vikramUser._id.toString(), aaravUser._id.toString()),
    status: 'pending',
    note: 'Hi Aarav, happy to exchange Node.js tips for SQL indexing practice.',
  });

  // 5. SkillCircles (Owner, title, targetSkill, learningGoal, 3-6 confirmed members, separate invitations)
  const reactCircle = await SkillCircleModel.create({
    owner: ananyaUser._id,
    title: 'React & TypeScript Lab',
    targetSkill: 'React',
    focusSkills: ['React', 'TypeScript', 'Component Architecture'],
    learningGoal: 'Build a reusable, accessible component library across 4 weekly lab sessions',
    description: 'Microtek College BCA, MCA, and BSc IT frontend peer circle.',
    college: 'Microtek College',
    location: 'Computer Lab 2',
    scheduleSummary: 'Thu · 4:00 PM',
    minMembers: 3,
    maxMembers: 6,
    circleStatus: 'active',
    isPrivate: true,
    members: [
      { user: ananyaUser._id, role: 'owner', joinedAt: new Date() },
      { user: aaravUser._id, role: 'member', joinedAt: new Date() },
      { user: rohanUser._id, role: 'member', joinedAt: new Date() },
      { user: priyaUser._id, role: 'member', joinedAt: new Date() },
    ],
    invitations: [
      {
        user: vikramUser._id,
        invitedBy: ananyaUser._id,
        status: 'pending',
        invitedAt: new Date(),
      },
    ],
    notes: [
      {
        author: ananyaUser._id,
        content: 'Bring one custom hook or accessible modal component for Thursday in Computer Lab 2.',
        createdAt: new Date(),
      },
    ],
  });

  // 6. Sessions (Circle XOR Connection reference + topic, date/time, participants, progress)
  const completedSession = await SessionModel.create({
    sessionType: 'connection',
    connection: aaravAnanyaConn._id,
    organizer: aaravUser._id,
    topic: 'SQL Joins & Window Functions',
    agenda: 'LEFT JOIN edge cases, RANK() vs DENSE_RANK(), and query indexing.',
    scheduledDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    startTime: '4:30 PM',
    endTime: '5:30 PM',
    durationHours: 1.0,
    location: 'Computer Lab 1',
    participants: [aaravUser._id, ananyaUser._id],
    status: 'completed',
    progress: {
      completionSummary: 'Completed 5 analytical SQL query exercises using Microtek DBMS schemas.',
      skillsPracticed: ['SQL', 'Window Functions'],
      completedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      notes: [
        {
          author: aaravUser._id,
          summary: 'Covered LEFT JOIN vs correlated subqueries with execution plans.',
          skillsPracticed: ['SQL', 'Indexing'],
          recordedAt: new Date(),
        },
      ],
    },
  });

  await SessionModel.create({
    sessionType: 'circle',
    circle: reactCircle._id,
    organizer: ananyaUser._id,
    topic: 'React Hooks & State Patterns',
    agenda: 'Custom hooks for form validation and accessible modal patterns.',
    scheduledDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    startTime: '4:00 PM',
    endTime: '5:00 PM',
    durationHours: 1.0,
    location: 'Computer Lab 2',
    participants: [ananyaUser._id, aaravUser._id, rohanUser._id, priyaUser._id],
    status: 'confirmed',
  });

  // 7. Feedback (fromUser -> toUser for a completed session)
  await FeedbackModel.create([
    {
      fromUser: ananyaUser._id,
      toUser: aaravUser._id,
      session: completedSession._id,
      rating: 5,
      comment:
        'Clear whiteboard walkthrough of LEFT JOINs and window functions using practical DBMS examples.',
    },
    {
      fromUser: aaravUser._id,
      toUser: ananyaUser._id,
      session: completedSession._id,
      rating: 5,
      comment:
        'Great questions during the SQL session and shared helpful React TypeScript starter notes afterward.',
    },
  ]);

  console.log(
    'Seeded Microtek College sample records across all 7 MongoDB collections (Users, Profiles, Skills, Connections, SkillCircles, Sessions, Feedback).',
  );
  await disconnectDatabase();
}

const isDirectExecution =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectExecution) {
  seedDatabase().catch((err) => {
    const safeMsg = err instanceof Error ? err.message : 'Unexpected seed error';
    console.error(`Seed failed: ${safeMsg}`);
    process.exit(1);
  });
}
