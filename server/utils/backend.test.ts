import assert from 'node:assert/strict';
import test from 'node:test';
import mongoose from 'mongoose';
import { isValidMongoUri, maskMongoUri, sanitizeErrorMessage } from '../config/database';
import { assertProductionConfig } from '../config/env';
import {
  PRODUCTION_SEED_CONFIRMATION_TOKEN,
  validateSeedExecutionGuard,
} from '../scripts/seed';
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
import { computeCircleLifecycleStatus } from '../services/circle.service';
import {
  doSkillsMatch,
  evaluateStudentMatch,
  findOverlappingAvailability,
  isSameCollege,
  MatchStudentDTO,
  rankStudentMatches,
} from '../services/matching.service';
import { computeProfileCompletion } from '../services/profile.service';
import { computeMilestonePercent } from '../services/progress.service';
import { parseTimeToMinutes, validateSessionSchedule } from '../services/session.service';
import {
  createCircleSchema,
  createFeedbackSchema,
  createSessionSchema,
  escapeRegex,
  isSafeImageReference,
  registerSchema,
} from './validators';

const aarav: MatchStudentDTO = {
  id: 'u-aarav',
  name: 'Aarav Sharma',
  college: 'Microtek College',
  course: 'BCA',
  academicYear: '2nd Year',
  bio: 'BCA student focused on Python and SQL.',
  availability: [
    { day: 'Tue', morning: true, afternoon: true, evening: false },
    { day: 'Thu', morning: false, afternoon: true, evening: true },
  ],
  profileImage: '',
  preferredMode: 'In-person & Hybrid',
  averageRating: 4.9,
  ratingsCount: 5,
  sessionsCompleted: 6,
  skills: [
    { name: 'Python', normalizedName: 'python', category: 'Programming', type: 'teach', proficiency: 'Advanced' },
    { name: 'SQL', normalizedName: 'sql', category: 'Data & Databases', type: 'teach', proficiency: 'Intermediate' },
    { name: 'React', normalizedName: 'react', category: 'Frontend', type: 'learn', proficiency: 'Beginner' },
  ],
};

const ananyaReciprocal: MatchStudentDTO = {
  id: 'u-ananya',
  name: 'Ananya Verma',
  college: 'Microtek College',
  course: 'MCA',
  academicYear: '2nd Year',
  bio: 'MCA student building React apps.',
  availability: [
    { day: 'Tue', morning: false, afternoon: true, evening: false },
    { day: 'Thu', morning: false, afternoon: true, evening: true },
  ],
  profileImage: '',
  preferredMode: 'In-person & Hybrid',
  averageRating: 4.9,
  ratingsCount: 9,
  sessionsCompleted: 11,
  skills: [
    { name: 'React', normalizedName: 'react', category: 'Frontend', type: 'teach', proficiency: 'Advanced' },
    { name: 'SQL', normalizedName: 'sql', category: 'Data & Databases', type: 'learn', proficiency: 'Beginner' },
  ],
};

const oneWayExternalPeer: MatchStudentDTO = {
  id: 'u-external',
  name: 'Karan Mehta',
  college: 'Other Institute',
  course: 'BSc IT',
  academicYear: '3rd Year',
  bio: 'Teaches React at Intermediate level.',
  availability: [{ day: 'Fri', morning: true, afternoon: false, evening: false }],
  profileImage: '',
  preferredMode: 'Online Only',
  averageRating: 4.6,
  ratingsCount: 2,
  sessionsCompleted: 3,
  skills: [
    { name: 'React', normalizedName: 'react', category: 'Frontend', type: 'teach', proficiency: 'Intermediate' },
    { name: 'Rust', normalizedName: 'rust', category: 'Systems', type: 'learn', proficiency: 'Beginner' },
  ],
};

const unrelatedPeer: MatchStudentDTO = {
  id: 'u-unrelated',
  name: 'Neha Tiwari',
  college: 'Microtek College',
  course: 'BSc IT',
  academicYear: '2nd Year',
  bio: 'Design focused.',
  availability: [{ day: 'Tue', morning: false, afternoon: true, evening: false }],
  profileImage: '',
  preferredMode: 'In-person Only',
  averageRating: 4.7,
  ratingsCount: 3,
  sessionsCompleted: 4,
  skills: [
    { name: 'Figma', normalizedName: 'figma', category: 'Design', type: 'teach', proficiency: 'Advanced' },
    { name: 'Docker', normalizedName: 'docker', category: 'DevOps', type: 'learn', proficiency: 'Beginner' },
  ],
};

test('MongoDB Atlas URI validation and credential masking protect secrets', () => {
  assert.equal(isValidMongoUri('mongodb+srv://user:pass@cluster0.mongodb.net/campuscircle'), true);
  assert.equal(isValidMongoUri('mongodb://127.0.0.1:27017/campuscircle'), true);
  assert.equal(isValidMongoUri('postgres://user:pass@localhost/db'), false);
  assert.equal(isValidMongoUri(''), false);

  const masked = maskMongoUri('mongodb+srv://admin:SuperSecret123@cluster0.mongodb.net/campuscircle');
  assert.equal(masked, 'mongodb+srv://<redacted>@cluster0.mongodb.net/campuscircle');
  assert.ok(!masked.includes('SuperSecret123'));
});

test('all 7 ER Mongoose schemas enforce collection names, field validation, and invariants', async () => {
  assert.equal(UserModel.collection.collectionName, 'users');
  assert.equal(ProfileModel.collection.collectionName, 'profiles');
  assert.equal(SkillModel.collection.collectionName, 'skills');
  assert.equal(ConnectionModel.collection.collectionName, 'connections');
  assert.equal(SkillCircleModel.collection.collectionName, 'skillcircles');
  assert.equal(SessionModel.collection.collectionName, 'sessions');
  assert.equal(FeedbackModel.collection.collectionName, 'feedback');

  const userA = new mongoose.Types.ObjectId();
  const userB = new mongoose.Types.ObjectId();
  const circleId = new mongoose.Types.ObjectId();
  const connId = new mongoose.Types.ObjectId();

  // Users: invalid email fails
  const badUser = new UserModel({ email: 'not-an-email', passwordHash: 'hashed' });
  await assert.rejects(() => badUser.validate(), /valid email/i);

  // Profiles: invalid course fails
  const badProfile = new ProfileModel({
    user: userA,
    name: 'Aarav Sharma',
    college: 'Microtek College',
    course: 'MBA',
    academicYear: '2nd Year',
  });
  await assert.rejects(() => badProfile.validate(), /BCA, MCA, or BSc IT/);

  // Skills: pre-validate normalizes skill name
  const validSkill = new SkillModel({
    user: userA,
    name: '  React  ',
    category: 'Frontend',
    type: 'learn',
    proficiency: 'Beginner',
  });
  await validSkill.validate();
  assert.equal(validSkill.normalizedName, 'react');

  // Connections: self-connection fails pre-validate
  const selfConn = new ConnectionModel({ sender: userA, receiver: userA });
  await assert.rejects(() => selfConn.validate(), /same user/i);

  // SkillCircles: maxMembers > 6 fails validation
  const oversizedCircle = new SkillCircleModel({
    owner: userA,
    title: 'React Lab',
    targetSkill: 'React',
    learningGoal: 'Build accessible components weekly',
    location: 'Computer Lab 2',
    minMembers: 3,
    maxMembers: 8,
  });
  await assert.rejects(() => oversizedCircle.validate(), /cannot exceed 6/i);

  // Sessions: circle XOR connection invariant fails if both are provided
  const dualSession = new SessionModel({
    sessionType: 'circle',
    circle: circleId,
    connection: connId,
    organizer: userA,
    topic: 'React Hooks Lab',
    scheduledDate: new Date(),
    startTime: '4:00 PM',
    endTime: '5:00 PM',
    durationHours: 1,
    location: 'Computer Lab 2',
    participants: [userA, userB],
  });
  await assert.rejects(() => dualSession.validate(), /circleId only/i);

  // Feedback: self-feedback fails pre-validate
  const selfFeedback = new FeedbackModel({
    fromUser: userA,
    toUser: userA,
    session: new mongoose.Types.ObjectId(),
    rating: 5,
    comment: 'Trying to review myself should be rejected.',
  });
  await assert.rejects(() => selfFeedback.validate(), /themselves/i);
});

test('matching engine rewards reciprocal exchange, proficiency suitability, availability overlap, and same college', () => {
  const bestMatch = evaluateStudentMatch(aarav, ananyaReciprocal);
  const oneWayMatch = evaluateStudentMatch(aarav, oneWayExternalPeer);
  const noMatch = evaluateStudentMatch(aarav, unrelatedPeer);

  assert.ok(bestMatch, 'Reciprocal React/SQL peer should match');
  assert.ok(oneWayMatch, 'One-way React teacher should still match');
  assert.equal(noMatch, null, 'Student with no overlapping teach/learn skills should not match');

  assert.equal(bestMatch.isReciprocal, true);
  assert.equal(bestMatch.sameCollege, true);
  assert.deepEqual(bestMatch.overlappingSlots, ['Tue Afternoon', 'Thu Afternoon', 'Thu Evening']);
  assert.ok(bestMatch.score > oneWayMatch.score);
  assert.match(bestMatch.explanation, /React \(Advanced\)/);
  assert.match(bestMatch.explanation, /Reciprocal exchange/);
  assert.match(bestMatch.explanation, /Microtek College/);

  const ranked = rankStudentMatches(aarav, [oneWayExternalPeer, unrelatedPeer, ananyaReciprocal]);
  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].candidate.id, 'u-ananya');
  assert.equal(ranked[1].candidate.id, 'u-external');
});

test('findOverlappingAvailability returns exact overlapping day/period strings', () => {
  const overlaps = findOverlappingAvailability(aarav.availability, ananyaReciprocal.availability);
  assert.deepEqual(overlaps, ['Tue Afternoon', 'Thu Afternoon', 'Thu Evening']);
});

test('Skill Circle lifecycle activates strictly at >= 3 confirmed members and preserves completed state', () => {
  assert.equal(computeCircleLifecycleStatus('forming', 1, 3), 'forming');
  assert.equal(computeCircleLifecycleStatus('forming', 2, 3), 'forming');
  assert.equal(computeCircleLifecycleStatus('forming', 3, 3), 'active');
  assert.equal(computeCircleLifecycleStatus('active', 6, 3), 'active');
  assert.equal(computeCircleLifecycleStatus('active', 2, 3), 'forming');
  assert.equal(computeCircleLifecycleStatus('completed', 2, 3), 'completed');
});

test('buildConnectionPairKey produces identical key regardless of request direction', () => {
  const keyAB = buildConnectionPairKey('65f1a0000000000000000001', '65f1a0000000000000000002');
  const keyBA = buildConnectionPairKey('65f1a0000000000000000002', '65f1a0000000000000000001');
  assert.equal(keyAB, keyBA);
});

test('security validators block unsafe image URLs, invalid courses, invalid circle limits, and bad ratings', () => {
  assert.equal(isSafeImageReference('/src/assets/images/avatar.jpg'), true);
  assert.equal(isSafeImageReference('https://example.com/photo.jpg'), true);
  assert.equal(isSafeImageReference('javascript:alert(1)'), false);
  assert.equal(isSafeImageReference('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeImageReference('/../etc/passwd'), false);

  assert.equal(escapeRegex('C++ (v2).*'), 'C\\+\\+ \\(v2\\)\\.\\*');

  const badReg = registerSchema.safeParse({
    name: 'Aarav Sharma',
    email: 'aarav@microtek.edu.in',
    password: 'short',
    course: 'MBA',
    academicYear: '2nd Year',
  });
  assert.equal(badReg.success, false);

  const badCircleCapacity = createCircleSchema.safeParse({
    title: 'React Lab',
    targetSkill: 'React',
    learningGoal: 'Build accessible components weekly',
    location: 'Computer Lab 2',
    minMembers: 2,
    maxMembers: 8,
  });
  assert.equal(badCircleCapacity.success, false);

  const badSessionBothRefs = createSessionSchema.safeParse({
    topic: 'Dual Session',
    sessionType: 'connection',
    connectionId: '65f1a0000000000000000001',
    circleId: '65f1a0000000000000000002',
    scheduledDate: '2026-12-20T10:00:00.000Z',
    startTime: '4:00 PM',
    endTime: '5:00 PM',
    durationHours: 1,
    location: 'Computer Lab 2',
  });
  assert.equal(badSessionBothRefs.success, false);

  const badFeedbackRating = createFeedbackSchema.safeParse({
    sessionId: '65f1a0000000000000000001',
    toUserId: '65f1a0000000000000000002',
    rating: 6,
    comment: 'Too high rating should fail validation.',
  });
  assert.equal(badFeedbackRating.success, false);
});

test('progress milestone percentage and profile completion calculate accurately', () => {
  assert.equal(computeMilestonePercent([]), 0);
  assert.equal(computeMilestonePercent([{ done: true }, { done: true }, { done: false }]), 67);

  const completion = computeProfileCompletion(
    {
      name: 'Aarav Sharma',
      college: 'Microtek College',
      course: 'BCA',
      bio: 'BCA 2nd Year student building Python backends and learning React.',
      availability: [
        { day: 'Mon', morning: false, afternoon: true, evening: false },
        { day: 'Tue', morning: true, afternoon: false, evening: false },
        { day: 'Thu', morning: false, afternoon: true, evening: false },
      ],
    },
    2,
    2,
  );
  assert.equal(completion.percent, 100);
});

test('assertProductionConfig rejects missing or weak JWT_SECRET in production only', () => {
  assert.doesNotThrow(() =>
    assertProductionConfig({
      isProduction: false,
      hasConfiguredJwtSecret: false,
      jwtSecret: 'ephemeral',
    }),
  );

  assert.throws(
    () =>
      assertProductionConfig({
        isProduction: true,
        hasConfiguredJwtSecret: false,
        jwtSecret: '',
      }),
    /JWT_SECRET environment variable is required/i,
  );

  assert.throws(
    () =>
      assertProductionConfig({
        isProduction: true,
        hasConfiguredJwtSecret: true,
        jwtSecret: 'too-short-secret',
      }),
    /at least 32 characters/i,
  );

  assert.doesNotThrow(() =>
    assertProductionConfig({
      isProduction: true,
      hasConfiguredJwtSecret: true,
      jwtSecret: 'a-very-strong-production-secret-at-least-32-chars',
    }),
  );
});

test('parseTimeToMinutes and validateSessionSchedule enforce valid formats, ordering, and non-past dates', () => {
  assert.equal(parseTimeToMinutes('09:30'), 570);
  assert.equal(parseTimeToMinutes('16:45'), 1005);
  assert.equal(parseTimeToMinutes('4:00 PM'), 960);
  assert.equal(parseTimeToMinutes('12:00 AM'), 0);
  assert.equal(parseTimeToMinutes('25:99'), null);

  const now = new Date('2026-06-15T10:00:00.000Z');
  const valid = validateSessionSchedule('2026-06-20', '14:00', '15:30', now);
  assert.equal(valid.computedDurationHours, 1.5);

  assert.throws(
    () => validateSessionSchedule('2026-06-20', '16:00', '15:00', now),
    /End time must be strictly after start time/i,
  );

  assert.throws(
    () => validateSessionSchedule('2026-06-10', '14:00', '15:00', now),
    /past/i,
  );
});

test('doSkillsMatch handles aliases and compound skills without false positives, and Student A/B/C reciprocal matches score accurately', () => {
  assert.equal(doSkillsMatch('React', 'React.js'), true);
  assert.equal(doSkillsMatch('C++', 'CPP'), true);
  assert.equal(doSkillsMatch('Git & GitHub', 'Git & Github'), true);
  assert.equal(doSkillsMatch('Git & GitHub', 'GitHub'), true);
  assert.equal(doSkillsMatch('Java', 'JavaScript'), false);
  assert.equal(isSameCollege('Microtek College', 'Microtek College of Management and Technology'), true);
  assert.equal(isSameCollege('Microtek College', 'Other Institute'), false);

  const studentA: MatchStudentDTO = {
    id: 'student-a',
    name: 'Student A',
    college: 'Microtek College',
    course: 'BCA',
    academicYear: '3rd Year',
    bio: 'Teaches C++ and Git & GitHub, learning React and SQL.',
    availability: [{ day: 'Mon', morning: false, afternoon: true, evening: false }],
    profileImage: '',
    preferredMode: 'In-person & Hybrid',
    averageRating: 4.5,
    ratingsCount: 2,
    sessionsCompleted: 2,
    skills: [
      { name: 'C++', normalizedName: 'c++', category: 'Programming', type: 'teach', proficiency: 'Intermediate' },
      { name: 'Git & GitHub', normalizedName: 'git & github', category: 'Tools', type: 'teach', proficiency: 'Intermediate' },
      { name: 'React', normalizedName: 'react', category: 'Web Development', type: 'learn', proficiency: 'Beginner' },
      { name: 'SQL', normalizedName: 'sql', category: 'Databases', type: 'learn', proficiency: 'Beginner' },
    ],
  };

  const studentB: MatchStudentDTO = {
    id: 'student-b',
    name: 'Student B',
    college: 'Microtek College',
    course: 'BCA',
    academicYear: '2nd Year',
    bio: 'Teaches React and JavaScript, learning C++ and Python.',
    availability: [{ day: 'Mon', morning: false, afternoon: true, evening: false }],
    profileImage: '',
    preferredMode: 'In-person & Hybrid',
    averageRating: 4.8,
    ratingsCount: 3,
    sessionsCompleted: 5,
    skills: [
      { name: 'React', normalizedName: 'react', category: 'Web Development', type: 'teach', proficiency: 'Advanced' },
      { name: 'JavaScript', normalizedName: 'javascript', category: 'Programming', type: 'teach', proficiency: 'Intermediate' },
      { name: 'C++', normalizedName: 'c++', category: 'Programming', type: 'learn', proficiency: 'Beginner' },
      { name: 'Python', normalizedName: 'python', category: 'Programming', type: 'learn', proficiency: 'Beginner' },
    ],
  };

  const studentC: MatchStudentDTO = {
    id: 'student-c',
    name: 'Student C',
    college: 'Microtek College',
    course: 'MCA',
    academicYear: '1st Year',
    bio: 'Teaches Python and SQL, learning Git & GitHub and Java.',
    availability: [{ day: 'Mon', morning: false, afternoon: true, evening: false }],
    profileImage: '',
    preferredMode: 'In-person & Hybrid',
    averageRating: 4.7,
    ratingsCount: 2,
    sessionsCompleted: 3,
    skills: [
      { name: 'Python', normalizedName: 'python', category: 'Programming', type: 'teach', proficiency: 'Intermediate' },
      { name: 'SQL', normalizedName: 'sql', category: 'Databases', type: 'teach', proficiency: 'Intermediate' },
      { name: 'Git & GitHub', normalizedName: 'git & github', category: 'Tools', type: 'learn', proficiency: 'Beginner' },
      { name: 'Java', normalizedName: 'java', category: 'Programming', type: 'learn', proficiency: 'Beginner' },
    ],
  };

  // Self-exclusion
  assert.equal(evaluateStudentMatch(studentA, studentA), null);

  const matchAB = evaluateStudentMatch(studentA, studentB);
  const matchAC = evaluateStudentMatch(studentA, studentC);
  assert.ok(matchAB && matchAC);
  assert.equal(matchAB.isReciprocal, true);
  assert.equal(matchAC.isReciprocal, true);
  assert.deepEqual(
    matchAB.matchedSkills.theyTeachYouWant.map((m) => m.skill),
    ['React'],
  );
  assert.deepEqual(
    matchAB.matchedSkills.youTeachTheyWant.map((m) => m.skill),
    ['C++'],
  );
  assert.deepEqual(
    matchAC.matchedSkills.theyTeachYouWant.map((m) => m.skill),
    ['SQL'],
  );
  assert.deepEqual(
    matchAC.matchedSkills.youTeachTheyWant.map((m) => m.skill),
    ['Git & GitHub'],
  );
  assert.ok(matchAB.score >= 70 && matchAC.score >= 70);
});

test('seed script security guard blocks production by default, rejects missing/weak passwords, and never leaks credentials', () => {
  const strongPassword = 'CampusCircle#Seed2026!';

  // Production blocked by default even with strong password
  const prodBlocked = validateSeedExecutionGuard({
    NODE_ENV: 'production',
    SEED_DEMO_PASSWORD: strongPassword,
  });
  assert.equal(prodBlocked.allowed, false);
  if (!prodBlocked.allowed) {
    assert.equal(prodBlocked.code, 'PRODUCTION_BLOCKED');
    assert.ok(!prodBlocked.reason.includes(strongPassword));
  }

  // Production blocked if only ALLOW_PRODUCTION_SEED is set without confirmation token
  const prodPartial = validateSeedExecutionGuard({
    NODE_ENV: 'production',
    ALLOW_PRODUCTION_SEED: 'true',
    SEED_DEMO_PASSWORD: strongPassword,
  });
  assert.equal(prodPartial.allowed, false);

  // Production allowed ONLY with explicit double opt-in and strong password
  const prodExplicit = validateSeedExecutionGuard({
    NODE_ENV: 'production',
    ALLOW_PRODUCTION_SEED: 'true',
    CONFIRM_PRODUCTION_SEED: PRODUCTION_SEED_CONFIRMATION_TOKEN,
    SEED_DEMO_PASSWORD: strongPassword,
  });
  assert.equal(prodExplicit.allowed, true);

  // Missing password rejected (no hardcoded fallback)
  const missingPw = validateSeedExecutionGuard({
    NODE_ENV: 'development',
  });
  assert.equal(missingPw.allowed, false);
  if (!missingPw.allowed) {
    assert.equal(missingPw.code, 'MISSING_PASSWORD');
  }

  // Weak password rejected and never echoed
  const weakPw = validateSeedExecutionGuard({
    NODE_ENV: 'development',
    SEED_DEMO_PASSWORD: 'weakpassword',
  });
  assert.equal(weakPw.allowed, false);
  if (!weakPw.allowed) {
    assert.equal(weakPw.code, 'WEAK_PASSWORD');
    assert.ok(!weakPw.reason.includes('weakpassword'));
  }

  // Error sanitization redacts MongoDB URIs, password params, and bearer tokens
  const sanitized = sanitizeErrorMessage(
    'Failed mongodb+srv://alice:TopSecret99!@cluster0.mongodb.net/campuscircle with password=AnotherSecret and Bearer eyJhbGciOi.payload.sig',
  );
  assert.ok(!sanitized.includes('TopSecret99!'));
  assert.ok(!sanitized.includes('AnotherSecret'));
  assert.ok(!sanitized.includes('eyJhbGciOi'));
});



