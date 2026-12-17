import { z } from 'zod';

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

export const objectIdSchema = z
  .string()
  .trim()
  .regex(OBJECT_ID_REGEX, 'Invalid resource identifier.');

export function isSafeImageReference(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//') && !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const courseEnum = z.enum(['BCA', 'MCA', 'BSc IT']);
export const academicYearEnum = z.enum(['1st Year', '2nd Year', '3rd Year']);
export const proficiencyEnum = z.enum(['Beginner', 'Intermediate', 'Advanced']);
export const skillTypeEnum = z.enum(['teach', 'learn']);
export const dayEnum = z.enum(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);

export const availabilitySlotSchema = z.object({
  day: dayEnum,
  morning: z.boolean(),
  afternoon: z.boolean(),
  evening: z.boolean(),
});

// 1. Auth
export const initialSkillInputSchema = z.object({
  name: z.string().trim().min(2, 'Skill name must be at least 2 characters.').max(80),
  category: z.string().trim().min(2, 'Category is required.').max(60),
  type: skillTypeEnum,
  proficiency: proficiencyEnum,
  description: z.string().trim().max(400).optional().default('Added during registration.'),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(100),
  email: z.string().trim().email('Enter a valid college email address.').max(160),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128, 'Password cannot exceed 128 characters.'),
  college: z.string().trim().min(2).max(120).default('Microtek College'),
  course: courseEnum,
  academicYear: academicYearEnum,
  bio: z.string().trim().max(600).optional().default(''),
  profileImage: z
    .string()
    .trim()
    .max(500)
    .optional()
    .default('')
    .refine(isSafeImageReference, 'Profile image must be a relative path or HTTPS URL.'),
  initialSkills: z.array(initialSkillInputSchema).max(6).optional().default([]),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid college email address.').max(160),
  password: z.string().min(1, 'Password is required.').max(128),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.').max(128),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters.')
    .max(128),
});

// 2. Profiles
export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  college: z.string().trim().min(2).max(120).optional(),
  course: courseEnum.optional(),
  academicYear: academicYearEnum.optional(),
  bio: z.string().trim().max(600).optional(),
  availability: z.array(availabilitySlotSchema).min(1).max(7).optional(),
  profileImage: z
    .string()
    .trim()
    .max(500)
    .refine(isSafeImageReference, 'Profile image must be a relative path or HTTPS URL.')
    .optional(),
  preferredMode: z.enum(['In-person & Hybrid', 'In-person Only', 'Online Only']).optional(),
  publicDirectory: z.boolean().optional(),
});

// 3. Skills
export const createSkillSchema = z.object({
  name: z.string().trim().min(2, 'Skill name must be at least 2 characters.').max(80),
  category: z.string().trim().min(2, 'Category is required.').max(60),
  type: skillTypeEnum,
  proficiency: proficiencyEnum,
  description: z.string().trim().max(400).optional().default(''),
});

export const updateSkillSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  category: z.string().trim().min(2).max(60).optional(),
  type: skillTypeEnum.optional(),
  proficiency: proficiencyEnum.optional(),
  description: z.string().trim().max(400).optional(),
});

const emptyToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

// 4. Discovery
export const discoverStudentsQuerySchema = z.object({
  q: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
  college: z.preprocess(emptyToUndefined, z.string().trim().max(120).optional()),
  course: z.preprocess(emptyToUndefined, courseEnum.optional()),
  skill: z.preprocess(emptyToUndefined, z.string().trim().max(80).optional()),
  skillType: z.preprocess(emptyToUndefined, skillTypeEnum.optional().default('teach')),
  proficiency: z.preprocess(emptyToUndefined, proficiencyEnum.optional()),
  day: z.preprocess(emptyToUndefined, dayEnum.optional()),
  sortBy: z.preprocess(
    emptyToUndefined,
    z.enum(['rating', 'sessions', 'newest']).optional().default('rating'),
  ),
  limit: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(50).optional().default(20),
  ),
  page: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(100).optional().default(1),
  ),
});

// 5. Matching
export const matchingQuerySchema = z.object({
  limit: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(30).optional().default(10),
  ),
  sameCollegeOnly: z.preprocess(
    emptyToUndefined,
    z
      .enum(['true', 'false'])
      .optional()
      .transform((v) => v === 'true'),
  ),
});

// 6. Connections (sender -> receiver)
export const createConnectionSchema = z.object({
  receiverId: objectIdSchema,
  note: z.string().trim().max(400).optional().default(''),
});

export const updateConnectionStatusSchema = z.object({
  status: z.enum(['accepted', 'declined']),
});

// 7. SkillCircles (owner, title, targetSkill, learningGoal, 3-6 confirmed members)
export const createCircleSchema = z
  .object({
    title: z.string().trim().min(3, 'Circle title must be at least 3 characters.').max(120),
    targetSkill: z.string().trim().min(2, 'Target skill must be at least 2 characters.').max(80),
    learningGoal: z.string().trim().min(10, 'Learning goal must be at least 10 characters.').max(300),
    description: z.string().trim().max(1000).optional().default(''),
    college: z.string().trim().min(2).max(120).optional(),
    focusSkills: z.array(z.string().trim().min(1).max(60)).max(8).optional().default([]),
    location: z.string().trim().min(2).max(140),
    scheduleSummary: z.string().trim().max(120).optional().default(''),
    minMembers: z.number().int().min(3).max(6).optional().default(3),
    maxMembers: z.number().int().min(3).max(6).optional().default(6),
    isPrivate: z.boolean().optional().default(true),
  })
  .refine((data) => data.minMembers <= data.maxMembers, {
    message: 'minMembers cannot exceed maxMembers.',
    path: ['minMembers'],
  });

export const inviteToCircleSchema = z.object({
  userId: objectIdSchema,
});

export const respondInvitationSchema = z.object({
  decision: z.enum(['accepted', 'declined']),
});

export const updateCircleStatusSchema = z.object({
  circleStatus: z.enum(['completed']),
});

export const addCircleNoteSchema = z.object({
  content: z.string().trim().min(2, 'Note cannot be empty.').max(1000),
});

// 8. Sessions (topic, circle XOR connection, date/time, progress)
export const createSessionSchema = z
  .object({
    topic: z.string().trim().min(3, 'Session topic must be at least 3 characters.').max(140),
    agenda: z.string().trim().max(1000).optional().default(''),
    sessionType: z.enum(['connection', 'circle']),
    connectionId: objectIdSchema.optional(),
    circleId: objectIdSchema.optional(),
    scheduledDate: z
      .string()
      .trim()
      .refine((v) => !Number.isNaN(Date.parse(v)), 'Provide a valid ISO date string.'),
    startTime: z.string().trim().min(2).max(32),
    endTime: z.string().trim().min(2).max(32),
    durationHours: z.number().min(0.25).max(6),
    location: z.string().trim().min(2).max(160),
  })
  .refine(
    (data) =>
      (data.sessionType === 'connection' && Boolean(data.connectionId) && !data.circleId) ||
      (data.sessionType === 'circle' && Boolean(data.circleId) && !data.connectionId),
    {
      message:
        'Provide connectionId for connection sessions or circleId for circle sessions (not both).',
      path: ['sessionType'],
    },
  );

export const updateSessionStatusSchema = z.object({
  status: z.enum(['confirmed', 'completed', 'cancelled']),
  completionSummary: z.string().trim().max(1000).optional(),
});

export const recordSessionProgressSchema = z.object({
  summary: z.string().trim().min(5, 'Progress summary must be at least 5 characters.').max(1000),
  skillsPracticed: z.array(z.string().trim().min(1).max(60)).max(10).optional().default([]),
});

// 9. Progress Tracks (embedded on Profiles)
export const createTrackSchema = z.object({
  skillName: z.string().trim().min(2).max(100),
  accent: z.enum(['primary', 'secondary', 'tertiary']).optional().default('tertiary'),
  milestones: z
    .array(z.string().trim().min(2).max(160))
    .min(1, 'Include at least one milestone.')
    .max(20),
});

export const toggleMilestoneSchema = z.object({
  done: z.boolean(),
});

// 10. Feedback (fromUser -> toUser for a completed session)
export const createFeedbackSchema = z.object({
  sessionId: objectIdSchema,
  toUserId: objectIdSchema,
  rating: z.number().int().min(1, 'Rating must be between 1 and 5.').max(5),
  comment: z.string().trim().min(10, 'Comment must be at least 10 characters.').max(1000),
});
