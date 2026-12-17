import assert from 'node:assert/strict';
import test, { after, before, beforeEach } from 'node:test';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApiApp } from '../app';
import { env } from '../config/env';
import { ProfileModel, SessionModel, SkillModel, UserModel } from '../models';
import { checkDatabaseEmptyForSeed } from '../scripts/seed';
import {
  registerStudent as registerStudentService,
  saveInitialRegistrationSkills,
} from '../services/auth.service';
import { adaptDiscoveredAndMatchedPeers } from '../../src/services/adapters';

let mongoServer: MongoMemoryServer;
const app = createApiApp();

function futureDateIso(daysAhead = 5): string {
  const dt = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  const yyyy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

async function registerStudent(params: {
  name: string;
  email: string;
  password?: string;
  course?: 'BCA' | 'MCA' | 'BSc IT';
  academicYear?: '1st Year' | '2nd Year' | '3rd Year';
  college?: string;
}) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({
      name: params.name,
      email: params.email,
      password: params.password ?? 'CampusPass123!',
      college: params.college ?? 'Microtek College',
      course: params.course ?? 'BCA',
      academicYear: params.academicYear ?? '2nd Year',
    });

  assert.equal(res.status, 201, `Expected 201 for ${params.email}, got ${res.status}: ${JSON.stringify(res.body)}`);
  const setCookie = res.headers['set-cookie'];
  const cookieHeader = Array.isArray(setCookie) ? setCookie.map((c) => c.split(';')[0]).join('; ') : '';

  return {
    token: res.body.data.token as string,
    id: res.body.data.student.id as string,
    student: res.body.data.student,
    cookieHeader,
  };
}

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

after(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

test('1. Authentication & Security: register, duplicate rejection, HttpOnly cookie session, CSRF guard, password change, logout & expired JWT', async () => {
  const healthRes = await request(app).get('/api/health');
  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.body.database.connected, true);

  // Unauthenticated access to protected route returns 401
  const unauthRes = await request(app).get('/api/profiles/me');
  assert.equal(unauthRes.status, 401);

  // Register Student A
  const regRes = await request(app).post('/api/auth/register').send({
    name: 'Aarav Sharma',
    email: 'aarav.auth@microtek.edu.in',
    password: 'Password123!',
    college: 'Microtek College',
    course: 'BCA',
    academicYear: '2nd Year',
  });
  assert.equal(regRes.status, 201);
  assert.ok(regRes.body.data.token);
  assert.equal(regRes.body.data.student.email, 'aarav.auth@microtek.edu.in');
  assert.equal(regRes.body.data.student.passwordHash, undefined, 'Must never expose passwordHash');

  // Verify HttpOnly cookie is set
  const rawCookies = regRes.headers['set-cookie'] as unknown as string[];
  assert.ok(Array.isArray(rawCookies) && rawCookies.some((c) => c.startsWith('cc_session=') && c.includes('HttpOnly')));
  const cookieHeader = rawCookies.map((c) => c.split(';')[0]).join('; ');

  // Duplicate email returns 409
  const dupRes = await request(app).post('/api/auth/register').send({
    name: 'Aarav Copy',
    email: 'AARAV.AUTH@microtek.edu.in',
    password: 'Password123!',
    college: 'Microtek College',
    course: 'BCA',
    academicYear: '2nd Year',
  });
  assert.equal(dupRes.status, 409);

  // Wrong password returns 401
  const badLogin = await request(app).post('/api/auth/login').send({
    email: 'aarav.auth@microtek.edu.in',
    password: 'WrongPassword99!',
  });
  assert.equal(badLogin.status, 401);

  // Restore session via HttpOnly cookie only (no Authorization header)
  const meCookieRes = await request(app).get('/api/auth/me').set('Cookie', cookieHeader);
  assert.equal(meCookieRes.status, 200);
  assert.equal(meCookieRes.body.data.student.email, 'aarav.auth@microtek.edu.in');

  // CSRF protection: cookie-only mutation without X-Requested-With or Origin fails with 403
  const csrfBlocked = await request(app)
    .post('/api/skills')
    .set('Cookie', cookieHeader)
    .send({
      name: 'React',
      category: 'Frontend',
      type: 'learn',
      proficiency: 'Beginner',
    });
  assert.equal(csrfBlocked.status, 403);
  assert.equal(csrfBlocked.body.error.code, 'CSRF_FAILED');

  // Cookie-only mutation WITH X-Requested-With succeeds
  const csrfAllowed = await request(app)
    .post('/api/skills')
    .set('Cookie', cookieHeader)
    .set('X-Requested-With', 'CampusCircle')
    .send({
      name: 'React',
      category: 'Frontend',
      type: 'learn',
      proficiency: 'Beginner',
    });
  assert.equal(csrfAllowed.status, 201);

  // Change password revokes old token and returns refreshed token
  const oldToken = regRes.body.data.token as string;
  const changePwRes = await request(app)
    .patch('/api/auth/password')
    .set('Authorization', `Bearer ${oldToken}`)
    .send({ currentPassword: 'Password123!', newPassword: 'NewSecurePassword456!' });
  assert.equal(changePwRes.status, 200);
  const newToken = changePwRes.body.data.token as string;
  assert.ok(newToken && newToken !== oldToken);

  // Old token is rejected
  const staleRes = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${oldToken}`);
  assert.equal(staleRes.status, 401);

  // New token works
  const freshRes = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${newToken}`);
  assert.equal(freshRes.status, 200);

  // Logout revokes tokenVersion
  const logoutRes = await request(app)
    .post('/api/auth/logout')
    .set('Authorization', `Bearer ${newToken}`);
  assert.equal(logoutRes.status, 200);

  const afterLogoutRes = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${newToken}`);
  assert.equal(afterLogoutRes.status, 401);

  // Expired JWT is rejected with 401
  const expiredToken = jwt.sign(
    { sub: regRes.body.data.student.id, email: 'aarav.auth@microtek.edu.in', tokenVersion: 0 },
    env.jwtSecret,
    { expiresIn: -10 },
  );
  const expiredRes = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${expiredToken}`);
  assert.equal(expiredRes.status, 401);
});

test('2. Profiles & Skills CRUD + authorization boundaries + private profile protection', async () => {
  const userA = await registerStudent({ name: 'Ananya Verma', email: 'ananya.p@microtek.edu.in', course: 'MCA' });
  const userB = await registerStudent({ name: 'Rohan Patel', email: 'rohan.p@microtek.edu.in', course: 'BSc IT' });

  // Update own profile & make directory private
  const updateProfile = await request(app)
    .patch('/api/profiles/me')
    .set('Authorization', `Bearer ${userA.token}`)
    .send({
      bio: 'MCA student mentoring React and learning DSA.',
      publicDirectory: false,
      availability: [{ day: 'Tue', morning: false, afternoon: true, evening: true }],
    });
  assert.equal(updateProfile.status, 200);
  assert.equal(updateProfile.body.data.profile.publicDirectory, false);

  // Non-connected User B cannot read User A's private profile directly (403)
  const blockedPrivate = await request(app)
    .get(`/api/profiles/${userA.id}`)
    .set('Authorization', `Bearer ${userB.token}`);
  assert.equal(blockedPrivate.status, 403);

  // Private profile is also excluded from discovery & matching
  const discoveryRes = await request(app)
    .get('/api/students')
    .set('Authorization', `Bearer ${userB.token}`);
  assert.equal(discoveryRes.status, 200);
  assert.equal(discoveryRes.body.data.students.length, 0);

  // Create skills for User A
  const createSkill = await request(app)
    .post('/api/skills')
    .set('Authorization', `Bearer ${userA.token}`)
    .send({
      name: 'React',
      category: 'Frontend',
      type: 'teach',
      proficiency: 'Advanced',
      description: 'Hooks, routing, and TypeScript components.',
    });
  assert.equal(createSkill.status, 201);
  const skillId = createSkill.body.data.skill._id as string;

  // Duplicate skill for same user & type rejected (409)
  const dupSkill = await request(app)
    .post('/api/skills')
    .set('Authorization', `Bearer ${userA.token}`)
    .send({
      name: 'react',
      category: 'Frontend',
      type: 'teach',
      proficiency: 'Intermediate',
    });
  assert.equal(dupSkill.status, 409);

  // User B cannot update or delete User A's skill (403 Forbidden)
  const crossUpdate = await request(app)
    .patch(`/api/skills/${skillId}`)
    .set('Authorization', `Bearer ${userB.token}`)
    .send({ proficiency: 'Beginner' });
  assert.equal(crossUpdate.status, 403);

  const crossDelete = await request(app)
    .delete(`/api/skills/${skillId}`)
    .set('Authorization', `Bearer ${userB.token}`);
  assert.equal(crossDelete.status, 403);

  // Owner updates and deletes skill
  const ownUpdate = await request(app)
    .patch(`/api/skills/${skillId}`)
    .set('Authorization', `Bearer ${userA.token}`)
    .send({ proficiency: 'Intermediate' });
  assert.equal(ownUpdate.status, 200);
  assert.equal(ownUpdate.body.data.skill.proficiency, 'Intermediate');

  const ownDelete = await request(app)
    .delete(`/api/skills/${skillId}`)
    .set('Authorization', `Bearer ${userA.token}`);
  assert.equal(ownDelete.status, 200);
});

test('3. Connections rules: duplicate guard, self-request guard, unauthorized accept guard, decline & remove', async () => {
  const userA = await registerStudent({ name: 'Aarav', email: 'conn.a@microtek.edu.in' });
  const userB = await registerStudent({ name: 'Priya', email: 'conn.b@microtek.edu.in' });

  // Self-request blocked
  const selfReq = await request(app)
    .post('/api/connections')
    .set('Authorization', `Bearer ${userA.token}`)
    .send({ receiverId: userA.id });
  assert.equal(selfReq.status, 400);

  // Send request A -> B
  const sendRes = await request(app)
    .post('/api/connections')
    .set('Authorization', `Bearer ${userA.token}`)
    .send({ receiverId: userB.id, note: 'Let us exchange React and C++!' });
  assert.equal(sendRes.status, 201);
  const connId = sendRes.body.data.connection.id as string;

  // Duplicate request A -> B or B -> A blocked (409)
  const dupAB = await request(app)
    .post('/api/connections')
    .set('Authorization', `Bearer ${userA.token}`)
    .send({ receiverId: userB.id });
  assert.equal(dupAB.status, 409);

  const dupBA = await request(app)
    .post('/api/connections')
    .set('Authorization', `Bearer ${userB.token}`)
    .send({ receiverId: userA.id });
  assert.equal(dupBA.status, 409);

  // Sender A cannot accept their own outgoing request (403)
  const senderAccept = await request(app)
    .patch(`/api/connections/${connId}/status`)
    .set('Authorization', `Bearer ${userA.token}`)
    .send({ status: 'accepted' });
  assert.equal(senderAccept.status, 403);

  // Receiver B accepts
  const receiverAccept = await request(app)
    .patch(`/api/connections/${connId}/status`)
    .set('Authorization', `Bearer ${userB.token}`)
    .send({ status: 'accepted' });
  assert.equal(receiverAccept.status, 200);
  assert.equal(receiverAccept.body.data.connection.status, 'accepted');

  // Remove connection
  const removeRes = await request(app)
    .delete(`/api/connections/${connId}`)
    .set('Authorization', `Bearer ${userA.token}`);
  assert.equal(removeRes.status, 200);
});

test('4. Skill Circles: pending invites excluded from confirmed count, private privacy, max-6 concurrent race safety', async () => {
  const users = await Promise.all(
    Array.from({ length: 7 }, (_, i) =>
      registerStudent({
        name: `Student ${i + 1}`,
        email: `circle.s${i + 1}@microtek.edu.in`,
        course: i % 2 === 0 ? 'BCA' : 'MCA',
      }),
    ),
  );
  const [owner, s2, s3, s4, s5, s6, s7] = users;

  // Create private circle (owner is confirmed #1, status = forming)
  const createRes = await request(app)
    .post('/api/circles')
    .set('Authorization', `Bearer ${owner.token}`)
    .send({
      title: 'Private React Architecture Circle',
      targetSkill: 'React',
      learningGoal: 'Build clean component trees and custom hooks weekly',
      location: 'Computer Lab 2',
      minMembers: 3,
      maxMembers: 6,
      isPrivate: true,
    });
  assert.equal(createRes.status, 201);
  const circleId = createRes.body.data.circle.id as string;
  assert.equal(createRes.body.data.circle.circleStatus, 'forming');
  assert.equal(createRes.body.data.circle.confirmedCount, 1);

  // Non-invited outsider cannot view private circle or direct-join it (403)
  const outsiderRead = await request(app)
    .get(`/api/circles/${circleId}`)
    .set('Authorization', `Bearer ${s7.token}`);
  assert.equal(outsiderRead.status, 403);

  const outsiderJoin = await request(app)
    .post(`/api/circles/${circleId}/join`)
    .set('Authorization', `Bearer ${s7.token}`);
  assert.equal(outsiderJoin.status, 403);

  // Invite s2, s3, s4, s5, s6, s7 -> still 1 confirmed, status MUST stay forming!
  for (const invitee of [s2, s3, s4, s5, s6, s7]) {
    const inv = await request(app)
      .post(`/api/circles/${circleId}/invite`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ userId: invitee.id });
    assert.equal(inv.status, 200);
    assert.equal(inv.body.data.circle.confirmedCount, 1);
    assert.equal(inv.body.data.circle.circleStatus, 'forming');
  }

  // s2, s3, s4, s5 accept -> confirmed becomes 5, status becomes active once >= 3
  for (const invitee of [s2, s3, s4, s5]) {
    const acc = await request(app)
      .post(`/api/circles/${circleId}/invitations/respond`)
      .set('Authorization', `Bearer ${invitee.token}`)
      .send({ decision: 'accepted' });
    assert.equal(acc.status, 200);
  }

  const checkAtFive = await request(app)
    .get(`/api/circles/${circleId}`)
    .set('Authorization', `Bearer ${owner.token}`);
  assert.equal(checkAtFive.body.data.circle.confirmedCount, 5);
  assert.equal(checkAtFive.body.data.circle.circleStatus, 'active');

  // CONCURRENT RACE TEST: s6 and s7 accept simultaneously when only 1 slot remains (5/6)
  const [raceA, raceB] = await Promise.all([
    request(app)
      .post(`/api/circles/${circleId}/invitations/respond`)
      .set('Authorization', `Bearer ${s6.token}`)
      .send({ decision: 'accepted' }),
    request(app)
      .post(`/api/circles/${circleId}/invitations/respond`)
      .set('Authorization', `Bearer ${s7.token}`)
      .send({ decision: 'accepted' }),
  ]);

  const statuses = [raceA.status, raceB.status].sort();
  assert.deepEqual(statuses, [200, 409], 'Exactly one concurrent acceptance must succeed and the other must get 409 CIRCLE_FULL');

  const finalCircle = await request(app)
    .get(`/api/circles/${circleId}`)
    .set('Authorization', `Bearer ${owner.token}`);
  assert.equal(finalCircle.body.data.circle.confirmedCount, 6, 'Confirmed member count must never exceed 6');
});

test('5. Sessions scheduling rules: past date rejected, invalid time range rejected, forming circle rejected, conflict overlap rejected, atomic completion', async () => {
  const s1 = await registerStudent({ name: 'Kabir', email: 'sess.s1@microtek.edu.in' });
  const s2 = await registerStudent({ name: 'Diya', email: 'sess.s2@microtek.edu.in' });

  // Create forming circle (only 1 confirmed) -> scheduling circle session must fail (400)
  const circleRes = await request(app)
    .post('/api/circles')
    .set('Authorization', `Bearer ${s1.token}`)
    .send({
      title: 'SQL Optimization Study',
      targetSkill: 'SQL',
      learningGoal: 'Practice indexing and query plans',
      location: 'Library Room 1',
    });
  const formingCircleId = circleRes.body.data.circle.id as string;

  const formingSessionRes = await request(app)
    .post('/api/sessions')
    .set('Authorization', `Bearer ${s1.token}`)
    .send({
      topic: 'SQL Joins',
      sessionType: 'circle',
      circleId: formingCircleId,
      scheduledDate: futureDateIso(3),
      startTime: '15:00',
      endTime: '16:00',
      durationHours: 1,
      location: 'Library Room 1',
    });
  assert.equal(formingSessionRes.status, 400);
  assert.equal(formingSessionRes.body.error.code, 'CIRCLE_NOT_ACTIVE');

  // Pending connection -> 1:1 session rejected (400)
  const connRes = await request(app)
    .post('/api/connections')
    .set('Authorization', `Bearer ${s1.token}`)
    .send({ receiverId: s2.id });
  const connId = connRes.body.data.connection.id as string;

  const pendingConnSess = await request(app)
    .post('/api/sessions')
    .set('Authorization', `Bearer ${s1.token}`)
    .send({
      topic: 'Pending Peer Session',
      sessionType: 'connection',
      connectionId: connId,
      scheduledDate: futureDateIso(3),
      startTime: '15:00',
      endTime: '16:00',
      durationHours: 1,
      location: 'Lab 1',
    });
  assert.equal(pendingConnSess.status, 400);

  // Accept connection
  await request(app)
    .patch(`/api/connections/${connId}/status`)
    .set('Authorization', `Bearer ${s2.token}`)
    .send({ status: 'accepted' });

  // Past date rejected (400)
  const pastSess = await request(app)
    .post('/api/sessions')
    .set('Authorization', `Bearer ${s1.token}`)
    .send({
      topic: 'Past Session',
      sessionType: 'connection',
      connectionId: connId,
      scheduledDate: '2020-01-15',
      startTime: '15:00',
      endTime: '16:00',
      durationHours: 1,
      location: 'Lab 1',
    });
  assert.equal(pastSess.status, 400);
  assert.equal(pastSess.body.error.code, 'PAST_DATE');

  // End time before start time rejected (400)
  const badRangeSess = await request(app)
    .post('/api/sessions')
    .set('Authorization', `Bearer ${s1.token}`)
    .send({
      topic: 'Invalid Range',
      sessionType: 'connection',
      connectionId: connId,
      scheduledDate: futureDateIso(4),
      startTime: '17:00',
      endTime: '16:00',
      durationHours: 1,
      location: 'Lab 1',
    });
  assert.equal(badRangeSess.status, 400);
  assert.equal(badRangeSess.body.error.code, 'INVALID_TIME_RANGE');

  // Valid 1:1 session succeeds
  const validDate = futureDateIso(4);
  const validSess = await request(app)
    .post('/api/sessions')
    .set('Authorization', `Bearer ${s1.token}`)
    .send({
      topic: 'C++ Pointers Deep Dive',
      sessionType: 'connection',
      connectionId: connId,
      scheduledDate: validDate,
      startTime: '15:00',
      endTime: '16:30',
      durationHours: 1.5,
      location: 'Computer Lab 2',
    });
  assert.equal(validSess.status, 201);
  const sessionId = validSess.body.data.session.id as string;

  // Overlapping session for same participant on same date rejected (409 SESSION_CONFLICT)
  const conflictSess = await request(app)
    .post('/api/sessions')
    .set('Authorization', `Bearer ${s1.token}`)
    .send({
      topic: 'Overlapping Session',
      sessionType: 'connection',
      connectionId: connId,
      scheduledDate: validDate,
      startTime: '16:00',
      endTime: '17:00',
      durationHours: 1,
      location: 'Computer Lab 3',
    });
  assert.equal(conflictSess.status, 409);
  assert.equal(conflictSess.body.error.code, 'SESSION_CONFLICT');

  // Concurrent completion race: sessionsCompleted must increment ONLY ONCE (not twice!)
  await Promise.all([
    request(app)
      .patch(`/api/sessions/${sessionId}/status`)
      .set('Authorization', `Bearer ${s1.token}`)
      .send({ status: 'completed', completionSummary: 'Finished pointer exercises.' }),
    request(app)
      .patch(`/api/sessions/${sessionId}/status`)
      .set('Authorization', `Bearer ${s2.token}`)
      .send({ status: 'completed', completionSummary: 'Completed together.' }),
  ]);

  const progressAfter = await request(app)
    .get('/api/progress')
    .set('Authorization', `Bearer ${s1.token}`);
  assert.equal(progressAfter.status, 200);
  assert.equal(progressAfter.body.data.metrics.sessionsCompleted, 1);
  assert.equal(progressAfter.body.data.metrics.totalLearningHours, 1.5);
});

test('6. Full 3-Account Multi-User End-to-End Scenario (Microtek College: Student A, B, C + Outsider D)', async () => {
  // Register 3 Microtek College students + 1 outsider
  const studentA = await registerStudent({
    name: 'Aarav Sharma',
    email: 'aarav.e2e@microtek.edu.in',
    course: 'BCA',
    academicYear: '2nd Year',
  });
  const studentB = await registerStudent({
    name: 'Ananya Verma',
    email: 'ananya.e2e@microtek.edu.in',
    course: 'MCA',
    academicYear: '2nd Year',
  });
  const studentC = await registerStudent({
    name: 'Rohan Patel',
    email: 'rohan.e2e@microtek.edu.in',
    course: 'BSc IT',
    academicYear: '3rd Year',
  });
  const outsiderD = await registerStudent({
    name: 'Vikram Joshi',
    email: 'vikram.outsider@microtek.edu.in',
    course: 'BCA',
    academicYear: '1st Year',
  });

  // Update profiles with overlapping Tue/Thu Afternoon availability
  const sharedAvailability = [
    { day: 'Tue', morning: false, afternoon: true, evening: true },
    { day: 'Thu', morning: false, afternoon: true, evening: false },
  ];
  for (const s of [studentA, studentB, studentC]) {
    const pRes = await request(app)
      .patch('/api/profiles/me')
      .set('Authorization', `Bearer ${s.token}`)
      .send({
        bio: `${s.student.name} at Microtek College ready for peer skill exchange.`,
        availability: sharedAvailability,
      });
    assert.equal(pRes.status, 200);
  }

  // Add skills:
  // Student A: wants to learn React, can teach C++
  await request(app)
    .post('/api/skills')
    .set('Authorization', `Bearer ${studentA.token}`)
    .send({ name: 'React', category: 'Frontend', type: 'learn', proficiency: 'Beginner' });
  await request(app)
    .post('/api/skills')
    .set('Authorization', `Bearer ${studentA.token}`)
    .send({ name: 'C++', category: 'Programming', type: 'teach', proficiency: 'Advanced' });

  // Student B: wants to learn C++, can teach React
  await request(app)
    .post('/api/skills')
    .set('Authorization', `Bearer ${studentB.token}`)
    .send({ name: 'C++', category: 'Programming', type: 'learn', proficiency: 'Beginner' });
  await request(app)
    .post('/api/skills')
    .set('Authorization', `Bearer ${studentB.token}`)
    .send({ name: 'React', category: 'Frontend', type: 'teach', proficiency: 'Advanced' });

  // Student C: wants to learn React, can teach Python
  await request(app)
    .post('/api/skills')
    .set('Authorization', `Bearer ${studentC.token}`)
    .send({ name: 'React', category: 'Frontend', type: 'learn', proficiency: 'Beginner' });
  await request(app)
    .post('/api/skills')
    .set('Authorization', `Bearer ${studentC.token}`)
    .send({ name: 'Python', category: 'Programming', type: 'teach', proficiency: 'Advanced' });

  // Step 1: Student A fetches explainable match recommendations -> Student B must rank #1 as reciprocal match
  const matchRes = await request(app)
    .get('/api/matches')
    .set('Authorization', `Bearer ${studentA.token}`);
  assert.equal(matchRes.status, 200);
  assert.ok(matchRes.body.data.recommendations.length >= 1);
  const topMatch = matchRes.body.data.recommendations[0];
  assert.equal(topMatch.student.id, studentB.id);
  assert.equal(topMatch.match.isReciprocal, true);
  assert.match(topMatch.match.explanation, /React/i);
  assert.match(topMatch.match.explanation, /C\+\+/i);
  assert.match(topMatch.match.explanation, /Microtek College/i);

  // Step 2: Student A sends connection request to Student B -> Student B accepts
  const connCreate = await request(app)
    .post('/api/connections')
    .set('Authorization', `Bearer ${studentA.token}`)
    .send({ receiverId: studentB.id, note: 'Let us swap React and C++!' });
  assert.equal(connCreate.status, 201);
  const connId = connCreate.body.data.connection.id as string;

  const connAccept = await request(app)
    .patch(`/api/connections/${connId}/status`)
    .set('Authorization', `Bearer ${studentB.token}`)
    .send({ status: 'accepted' });
  assert.equal(connAccept.status, 200);
  assert.equal(connAccept.body.data.connection.status, 'accepted');

  // Step 3: Student A creates a private React Skill Circle
  const circleCreate = await request(app)
    .post('/api/circles')
    .set('Authorization', `Bearer ${studentA.token}`)
    .send({
      title: 'Microtek React Builders Circle',
      targetSkill: 'React',
      learningGoal: 'Build a full-stack React + TypeScript project together',
      location: 'Computer Lab 2',
      minMembers: 3,
      maxMembers: 6,
      isPrivate: true,
    });
  assert.equal(circleCreate.status, 201);
  const circleId = circleCreate.body.data.circle.id as string;
  assert.equal(circleCreate.body.data.circle.circleStatus, 'forming');
  assert.equal(circleCreate.body.data.circle.confirmedCount, 1);

  // Step 4: Student A invites Student B and Student C (must remain forming with 1 confirmed + 2 pending)
  await request(app)
    .post(`/api/circles/${circleId}/invite`)
    .set('Authorization', `Bearer ${studentA.token}`)
    .send({ userId: studentB.id });
  const afterBothInvites = await request(app)
    .post(`/api/circles/${circleId}/invite`)
    .set('Authorization', `Bearer ${studentA.token}`)
    .send({ userId: studentC.id });
  assert.equal(afterBothInvites.status, 200);
  assert.equal(afterBothInvites.body.data.circle.confirmedCount, 1);
  assert.equal(afterBothInvites.body.data.circle.pendingInvitationsCount, 2);
  assert.equal(afterBothInvites.body.data.circle.circleStatus, 'forming');

  // Step 5: Student B accepts -> still 2 confirmed, still forming
  const bAccept = await request(app)
    .post(`/api/circles/${circleId}/invitations/respond`)
    .set('Authorization', `Bearer ${studentB.token}`)
    .send({ decision: 'accepted' });
  assert.equal(bAccept.status, 200);
  assert.equal(bAccept.body.data.confirmedCount, 2);
  assert.equal(bAccept.body.data.circleStatus, 'forming');

  // Step 6: Student C accepts -> reaches 3 confirmed, automatically activates!
  const cAccept = await request(app)
    .post(`/api/circles/${circleId}/invitations/respond`)
    .set('Authorization', `Bearer ${studentC.token}`)
    .send({ decision: 'accepted' });
  assert.equal(cAccept.status, 200);
  assert.equal(cAccept.body.data.confirmedCount, 3);
  assert.equal(cAccept.body.data.circleStatus, 'active');

  // Outsider D cannot view private circle or post notes
  const outsiderCircle = await request(app)
    .get(`/api/circles/${circleId}`)
    .set('Authorization', `Bearer ${outsiderD.token}`);
  assert.equal(outsiderCircle.status, 403);

  // Step 7: Student A schedules a Skill Circle learning session (now allowed since circle is active with 3 members)
  const sessCreate = await request(app)
    .post('/api/sessions')
    .set('Authorization', `Bearer ${studentA.token}`)
    .send({
      topic: 'React Hooks & TypeScript Props Workshop',
      agenda: 'Walk through useState, useEffect, and typed API hooks.',
      sessionType: 'circle',
      circleId,
      scheduledDate: futureDateIso(6),
      startTime: '16:00',
      endTime: '17:30',
      durationHours: 1.5,
      location: 'Computer Lab 2',
    });
  assert.equal(sessCreate.status, 201);
  const sessionId = sessCreate.body.data.session.id as string;
  assert.equal(sessCreate.body.data.session.participants.length, 3);

  // Feedback BEFORE completion must be rejected (400)
  const earlyFeedback = await request(app)
    .post('/api/feedback')
    .set('Authorization', `Bearer ${studentB.token}`)
    .send({
      sessionId,
      toUserId: studentA.id,
      rating: 5,
      comment: 'Trying to submit feedback before session completes.',
    });
  assert.equal(earlyFeedback.status, 400);

  // Student B sees the session and records progress note
  const bSessions = await request(app)
    .get('/api/sessions')
    .set('Authorization', `Bearer ${studentB.token}`);
  assert.equal(bSessions.status, 200);
  assert.equal(bSessions.body.data.sessions.length, 1);

  const noteRes = await request(app)
    .post(`/api/sessions/${sessionId}/progress`)
    .set('Authorization', `Bearer ${studentB.token}`)
    .send({
      summary: 'Built reusable hooks and solved state lifting exercise.',
      skillsPracticed: ['React', 'TypeScript'],
    });
  assert.equal(noteRes.status, 201);
  assert.equal(noteRes.body.data.session.progress.notes.length, 1);

  // Step 8: Mark session completed
  const completeRes = await request(app)
    .patch(`/api/sessions/${sessionId}/status`)
    .set('Authorization', `Bearer ${studentA.token}`)
    .send({ status: 'completed', completionSummary: 'All 3 members completed the React workshop.' });
  assert.equal(completeRes.status, 200);
  assert.equal(completeRes.body.data.session.status, 'completed');

  // Outsider D cannot view session or submit feedback (403)
  const outsiderSess = await request(app)
    .get(`/api/sessions/${sessionId}`)
    .set('Authorization', `Bearer ${outsiderD.token}`);
  assert.equal(outsiderSess.status, 403);

  const outsiderFb = await request(app)
    .post('/api/feedback')
    .set('Authorization', `Bearer ${outsiderD.token}`)
    .send({
      sessionId,
      toUserId: studentA.id,
      rating: 5,
      comment: 'Outsider trying to spoof peer feedback.',
    });
  assert.equal(outsiderFb.status, 403);

  // Step 9: Submit peer feedback (B -> A: 5 stars, C -> A: 4 stars, A -> B: 5 stars)
  const fbBA = await request(app)
    .post('/api/feedback')
    .set('Authorization', `Bearer ${studentB.token}`)
    .send({
      sessionId,
      toUserId: studentA.id,
      rating: 5,
      comment: 'Aarav organized clear workshop examples and helped debug state issues.',
    });
  assert.equal(fbBA.status, 201);

  // Duplicate feedback B -> A for same session rejected (409)
  const dupFb = await request(app)
    .post('/api/feedback')
    .set('Authorization', `Bearer ${studentB.token}`)
    .send({
      sessionId,
      toUserId: studentA.id,
      rating: 5,
      comment: 'Duplicate review attempt must be blocked.',
    });
  assert.equal(dupFb.status, 409);

  // Self-feedback A -> A rejected (400)
  const selfFb = await request(app)
    .post('/api/feedback')
    .set('Authorization', `Bearer ${studentA.token}`)
    .send({
      sessionId,
      toUserId: studentA.id,
      rating: 5,
      comment: 'Self review must always be rejected.',
    });
  assert.equal(selfFb.status, 400);

  const fbCA = await request(app)
    .post('/api/feedback')
    .set('Authorization', `Bearer ${studentC.token}`)
    .send({
      sessionId,
      toUserId: studentA.id,
      rating: 4,
      comment: 'Great collaborative pace and clear React walkthrough.',
    });
  assert.equal(fbCA.status, 201);

  const fbAB = await request(app)
    .post('/api/feedback')
    .set('Authorization', `Bearer ${studentA.token}`)
    .send({
      sessionId,
      toUserId: studentB.id,
      rating: 5,
      comment: 'Ananya explained React hooks and TypeScript patterns clearly.',
    });
  assert.equal(fbAB.status, 201);

  // Step 10: Verify progress metrics & recalculated average ratings in MongoDB
  const trackCreate = await request(app)
    .post('/api/progress/tracks')
    .set('Authorization', `Bearer ${studentA.token}`)
    .send({
      skillName: 'React Fundamentals',
      accent: 'primary',
      milestones: ['Components & Props', 'Hooks & State'],
    });
  assert.equal(trackCreate.status, 201);
  const trackId = trackCreate.body.data.track._id as string;
  const milestoneId = trackCreate.body.data.track.milestones[0]._id as string;

  const toggleRes = await request(app)
    .patch(`/api/progress/tracks/${trackId}/milestones/${milestoneId}`)
    .set('Authorization', `Bearer ${studentA.token}`)
    .send({ done: true });
  assert.equal(toggleRes.status, 200);
  assert.equal(toggleRes.body.data.track.percent, 50);

  const progressA = await request(app)
    .get('/api/progress')
    .set('Authorization', `Bearer ${studentA.token}`);
  assert.equal(progressA.status, 200);
  assert.equal(progressA.body.data.metrics.sessionsCompleted, 1);
  assert.equal(progressA.body.data.metrics.totalLearningHours, 1.5);
  assert.equal(progressA.body.data.metrics.averagePeerRating, 4.5); // (5 + 4) / 2
  assert.equal(progressA.body.data.metrics.ratingsCount, 2);
  assert.equal(progressA.body.data.tracks.length, 1);
  assert.equal(progressA.body.data.tracks[0].percent, 50);

  const progressB = await request(app)
    .get('/api/progress')
    .set('Authorization', `Bearer ${studentB.token}`);
  assert.equal(progressB.body.data.metrics.averagePeerRating, 5);
  assert.equal(progressB.body.data.metrics.ratingsCount, 1);
});

test('7. Registration consistency: validated initialSkills saved cleanly, partial skill failure reported without failing account, and User rollback on Profile failure', async () => {
  // Valid registration with initialSkills saves Account + Profile + deduplicated starter skills in one request
  const regRes = await request(app).post('/api/auth/register').send({
    name: 'Meera Nair',
    email: 'meera.reg@microtek.edu.in',
    password: 'StrongPassword123!',
    college: 'Microtek College',
    course: 'BCA',
    academicYear: '2nd Year',
    initialSkills: [
      { name: 'C++', category: 'Programming', type: 'teach', proficiency: 'Intermediate' },
      { name: 'c++', category: 'Programming', type: 'teach', proficiency: 'Intermediate' },
      { name: 'React', category: 'Web Development', type: 'learn', proficiency: 'Beginner' },
    ],
  });
  assert.equal(regRes.status, 201);
  assert.equal(regRes.body.data.initialSkillsResult.created.length, 2);
  assert.equal(regRes.body.data.initialSkillsResult.failed.length, 0);

  const meeraToken = regRes.body.data.token as string;
  const meeraId = regRes.body.data.student.id as string;
  const skillsRes = await request(app)
    .get('/api/skills')
    .set('Authorization', `Bearer ${meeraToken}`);
  assert.equal(skillsRes.status, 200);
  assert.equal(skillsRes.body.data.skills.length, 2);

  // Partial failure in saveInitialRegistrationSkills reports failed skill explicitly without breaking existing skills
  const origSkillCreate = SkillModel.create.bind(SkillModel);
  let failOnce = true;
  (SkillModel as unknown as { create: typeof SkillModel.create }).create = (async (
    doc: Parameters<typeof SkillModel.create>[0],
  ) => {
    if (failOnce && typeof doc === 'object' && doc !== null && 'name' in doc && doc.name === 'Docker') {
      failOnce = false;
      throw new Error('Simulated transient skill write error');
    }
    return origSkillCreate(doc);
  }) as typeof SkillModel.create;

  try {
    const partial = await saveInitialRegistrationSkills(meeraId, [
      { name: 'Docker', category: 'Tools', type: 'learn', proficiency: 'Beginner' },
      { name: 'SQL', category: 'Databases', type: 'teach', proficiency: 'Intermediate' },
    ]);
    assert.equal(partial.created.length, 1);
    assert.equal(partial.created[0].name, 'SQL');
    assert.equal(partial.failed.length, 1);
    assert.equal(partial.failed[0].name, 'Docker');
    assert.match(partial.failed[0].reason, /Simulated transient skill write error/);
  } finally {
    (SkillModel as unknown as { create: typeof SkillModel.create }).create = origSkillCreate;
  }

  // Compensating rollback: if ProfileModel.create fails during registration, no orphaned User remains
  const origProfileCreate = ProfileModel.create.bind(ProfileModel);
  (ProfileModel as unknown as { create: typeof ProfileModel.create }).create = (async () => {
    throw new Error('Simulated profile write failure');
  }) as typeof ProfileModel.create;

  try {
    await assert.rejects(
      () =>
        registerStudentService({
          name: 'Orphan Check',
          email: 'orphan.check@microtek.edu.in',
          password: 'StrongPassword123!',
          college: 'Microtek College',
          course: 'MCA',
          academicYear: '1st Year',
        }),
      /Simulated profile write failure/,
    );
    const orphan = await UserModel.findOne({ email: 'orphan.check@microtek.edu.in' });
    assert.equal(orphan, null, 'User must be rolled back when Profile creation fails');
  } finally {
    (ProfileModel as unknown as { create: typeof ProfileModel.create }).create = origProfileCreate;
  }
});

test('8. Concurrent feedback submissions: duplicate race returns 409 DUPLICATE_FEEDBACK and parallel distinct ratings aggregate accurately', async () => {
  const s1 = await registerStudent({ name: 'Target Mentor', email: 'fb.target@microtek.edu.in' });
  const s2 = await registerStudent({ name: 'Reviewer Two', email: 'fb.r2@microtek.edu.in' });
  const s3 = await registerStudent({ name: 'Reviewer Three', email: 'fb.r3@microtek.edu.in' });
  const s4 = await registerStudent({ name: 'Reviewer Four', email: 'fb.r4@microtek.edu.in' });

  // Create open circle and activate via atomic joinPublicSkillCircle (4 confirmed members)
  const circleRes = await request(app)
    .post('/api/circles')
    .set('Authorization', `Bearer ${s1.token}`)
    .send({
      title: 'Open Algorithms Circle',
      targetSkill: 'DSA',
      learningGoal: 'Solve dynamic programming problems weekly',
      location: 'Library Room 3',
      isPrivate: false,
    });
  assert.equal(circleRes.status, 201);
  const circleId = circleRes.body.data.circle.id as string;

  for (const member of [s2, s3, s4]) {
    const joinRes = await request(app)
      .post(`/api/circles/${circleId}/join`)
      .set('Authorization', `Bearer ${member.token}`);
    assert.equal(joinRes.status, 200);
  }

  const activeCheck = await request(app)
    .get(`/api/circles/${circleId}`)
    .set('Authorization', `Bearer ${s1.token}`);
  assert.equal(activeCheck.body.data.circle.circleStatus, 'active');
  assert.equal(activeCheck.body.data.circle.confirmedCount, 4);

  // Schedule & complete a circle session
  const sessRes = await request(app)
    .post('/api/sessions')
    .set('Authorization', `Bearer ${s1.token}`)
    .send({
      topic: 'Recursion & Trees Practice',
      sessionType: 'circle',
      circleId,
      scheduledDate: futureDateIso(5),
      startTime: '14:00',
      endTime: '15:00',
      durationHours: 1,
      location: 'Library Room 3',
    });
  assert.equal(sessRes.status, 201);
  const sessionId = sessRes.body.data.session.id as string;

  const completeRes = await request(app)
    .patch(`/api/sessions/${sessionId}/status`)
    .set('Authorization', `Bearer ${s1.token}`)
    .send({ status: 'completed', completionSummary: 'Finished recursion tree exercises.' });
  assert.equal(completeRes.status, 200);

  // Concurrent duplicate race from Reviewer Two -> Target Mentor (3 simultaneous identical requests)
  const dupRace = await Promise.all([
    request(app)
      .post('/api/feedback')
      .set('Authorization', `Bearer ${s2.token}`)
      .send({
        sessionId,
        toUserId: s1.id,
        rating: 5,
        comment: 'Clear explanation of recursion base cases and tree traversal.',
      }),
    request(app)
      .post('/api/feedback')
      .set('Authorization', `Bearer ${s2.token}`)
      .send({
        sessionId,
        toUserId: s1.id,
        rating: 5,
        comment: 'Clear explanation of recursion base cases and tree traversal.',
      }),
    request(app)
      .post('/api/feedback')
      .set('Authorization', `Bearer ${s2.token}`)
      .send({
        sessionId,
        toUserId: s1.id,
        rating: 5,
        comment: 'Clear explanation of recursion base cases and tree traversal.',
      }),
  ]);

  const createdCount = dupRace.filter((r) => r.status === 201).length;
  const conflictResults = dupRace.filter((r) => r.status === 409);
  assert.equal(createdCount, 1, 'Exactly one concurrent duplicate feedback submission may succeed');
  assert.equal(conflictResults.length, 2, 'Remaining concurrent duplicate submissions must return 409');
  for (const res of conflictResults) {
    assert.equal(res.body.error.code, 'DUPLICATE_FEEDBACK');
  }

  // Parallel distinct submissions from Reviewer Three (4 stars) and Reviewer Four (3 stars)
  const [fb3, fb4] = await Promise.all([
    request(app)
      .post('/api/feedback')
      .set('Authorization', `Bearer ${s3.token}`)
      .send({
        sessionId,
        toUserId: s1.id,
        rating: 4,
        comment: 'Helpful walkthrough of binary tree depth-first traversal.',
      }),
    request(app)
      .post('/api/feedback')
      .set('Authorization', `Bearer ${s4.token}`)
      .send({
        sessionId,
        toUserId: s1.id,
        rating: 3,
        comment: 'Good session overall, would appreciate more practice time.',
      }),
  ]);
  assert.equal(fb3.status, 201);
  assert.equal(fb4.status, 201);

  // Average of [5, 4, 3] must be 4.0 and ratingsCount must be 3
  const targetProfile = await ProfileModel.findOne({ user: s1.id });
  assert.equal(targetProfile?.ratingsCount, 3);
  assert.equal(targetProfile?.averageRating, 4);
});

test('9. Session completion consistency: unauthorized blocked, failed stats update rolls back session status cleanly, and seed non-empty guard detects populated DB', async () => {
  const s1 = await registerStudent({ name: 'Host Student', email: 'sc.s1@microtek.edu.in' });
  const s2 = await registerStudent({ name: 'Peer Student', email: 'sc.s2@microtek.edu.in' });
  const outsider = await registerStudent({ name: 'Outsider Student', email: 'sc.out@microtek.edu.in' });

  // Non-empty DB guard detects existing records across collections
  const dbGuard = await checkDatabaseEmptyForSeed();
  assert.equal(dbGuard.isEmpty, false);
  assert.ok(dbGuard.nonEmptyCollections.some((c) => c.collection === 'users' && c.count === 3));

  const connRes = await request(app)
    .post('/api/connections')
    .set('Authorization', `Bearer ${s1.token}`)
    .send({ receiverId: s2.id });
  const connId = connRes.body.data.connection.id as string;
  await request(app)
    .patch(`/api/connections/${connId}/status`)
    .set('Authorization', `Bearer ${s2.token}`)
    .send({ status: 'accepted' });

  const sessRes = await request(app)
    .post('/api/sessions')
    .set('Authorization', `Bearer ${s1.token}`)
    .send({
      topic: 'Database Indexing Session',
      sessionType: 'connection',
      connectionId: connId,
      scheduledDate: futureDateIso(5),
      startTime: '11:00',
      endTime: '12:00',
      durationHours: 1,
      location: 'Lab 1',
    });
  assert.equal(sessRes.status, 201);
  const sessionId = sessRes.body.data.session.id as string;

  // Unauthorized outsider cannot complete session (403)
  const unauthComplete = await request(app)
    .patch(`/api/sessions/${sessionId}/status`)
    .set('Authorization', `Bearer ${outsider.token}`)
    .send({ status: 'completed' });
  assert.equal(unauthComplete.status, 403);

  // Simulate ProfileModel.bulkWrite failure during completion -> session status MUST roll back to 'scheduled'
  const origBulkWrite = ProfileModel.bulkWrite.bind(ProfileModel);
  (ProfileModel as unknown as { bulkWrite: typeof ProfileModel.bulkWrite }).bulkWrite = (async () => {
    throw new Error('Simulated profile stats failure');
  }) as typeof ProfileModel.bulkWrite;

  try {
    const failedComplete = await request(app)
      .patch(`/api/sessions/${sessionId}/status`)
      .set('Authorization', `Bearer ${s1.token}`)
      .send({ status: 'completed', completionSummary: 'Should rollback on stats failure' });
    assert.equal(failedComplete.status, 500);

    const sessionAfterFailure = await SessionModel.findById(sessionId);
    assert.equal(
      sessionAfterFailure?.status,
      'scheduled',
      'Session status must roll back to scheduled when profile stats update fails',
    );
    const p1 = await ProfileModel.findOne({ user: s1.id });
    assert.equal(p1?.sessionsCompleted, 0);
  } finally {
    (ProfileModel as unknown as { bulkWrite: typeof ProfileModel.bulkWrite }).bulkWrite = origBulkWrite;
  }

  // Now complete normally and verify exact consistency
  const okComplete = await request(app)
    .patch(`/api/sessions/${sessionId}/status`)
    .set('Authorization', `Bearer ${s1.token}`)
    .send({ status: 'completed', completionSummary: 'Completed cleanly after retry.' });
  assert.equal(okComplete.status, 200);

  const p1After = await ProfileModel.findOne({ user: s1.id });
  const p2After = await ProfileModel.findOne({ user: s2.id });
  assert.equal(p1After?.sessionsCompleted, 1);
  assert.equal(p2After?.sessionsCompleted, 1);
});

test('10. Frontend-to-API integration: GET /api/students + GET /api/matches adapt into accurate teach/learn skills, proficiency, real scores, honest empty state, and self-exclusion', async () => {
  const studentA = await registerStudent({
    name: 'Student A',
    email: 'map.a@microtek.edu.in',
    course: 'BCA',
    academicYear: '3rd Year',
  });
  const studentB = await registerStudent({
    name: 'Student B',
    email: 'map.b@microtek.edu.in',
    course: 'BCA',
    academicYear: '2nd Year',
  });
  const studentEmpty = await registerStudent({
    name: 'Student NoSkills',
    email: 'map.empty@microtek.edu.in',
    course: 'MCA',
    academicYear: '1st Year',
  });

  // Student A: teaches Git & GitHub + C++, learns SQL + React
  await request(app)
    .post('/api/skills')
    .set('Authorization', `Bearer ${studentA.token}`)
    .send({ name: 'Git & GitHub', category: 'Tools', type: 'teach', proficiency: 'Intermediate' });
  await request(app)
    .post('/api/skills')
    .set('Authorization', `Bearer ${studentA.token}`)
    .send({ name: 'C++', category: 'Programming', type: 'teach', proficiency: 'Intermediate' });
  await request(app)
    .post('/api/skills')
    .set('Authorization', `Bearer ${studentA.token}`)
    .send({ name: 'SQL', category: 'Databases', type: 'learn', proficiency: 'Beginner' });
  await request(app)
    .post('/api/skills')
    .set('Authorization', `Bearer ${studentA.token}`)
    .send({ name: 'React', category: 'Frontend', type: 'learn', proficiency: 'Beginner' });

  // Student B: teaches React (Advanced), learns C++ (Beginner)
  await request(app)
    .post('/api/skills')
    .set('Authorization', `Bearer ${studentB.token}`)
    .send({ name: 'React', category: 'Frontend', type: 'teach', proficiency: 'Advanced' });
  await request(app)
    .post('/api/skills')
    .set('Authorization', `Bearer ${studentB.token}`)
    .send({ name: 'C++', category: 'Programming', type: 'learn', proficiency: 'Beginner' });

  const [studentsRes, matchesRes, connectionsRes] = await Promise.all([
    request(app).get('/api/students?limit=50').set('Authorization', `Bearer ${studentA.token}`),
    request(app).get('/api/matches?limit=30').set('Authorization', `Bearer ${studentA.token}`),
    request(app).get('/api/connections').set('Authorization', `Bearer ${studentA.token}`),
  ]);

  assert.equal(studentsRes.status, 200);
  assert.equal(matchesRes.status, 200);
  assert.equal(connectionsRes.status, 200);

  // Feed actual API JSON payloads directly into frontend adapter
  const adaptedPeers = adaptDiscoveredAndMatchedPeers(
    studentsRes.body.data.students,
    matchesRes.body.data.recommendations,
    connectionsRes.body.data.all,
    studentA.id,
  );

  // Self must never appear
  assert.equal(adaptedPeers.some((p) => p.id === studentA.id), false);

  // Student B must be ranked #1 with full teach/learn skills, proficiency, and real non-zero reciprocal score
  const peerB = adaptedPeers.find((p) => p.id === studentB.id);
  assert.ok(peerB, 'Student B must be returned');
  assert.equal(adaptedPeers[0].id, studentB.id);
  assert.ok(peerB.matchScore > 0, `Expected non-zero match score, got ${peerB.matchScore}`);
  assert.equal(peerB.isReciprocal, true);
  assert.deepEqual(
    peerB.teaches.map((s) => `${s.name}:${s.level}`),
    ['React:Advanced'],
  );
  assert.deepEqual(
    peerB.wants.map((s) => `${s.name}:${s.level}`),
    ['C++:Beginner'],
  );

  // Student with no skills must show honest empty state (no fabricated skills, 0% match)
  const peerEmpty = adaptedPeers.find((p) => p.id === studentEmpty.id);
  assert.ok(peerEmpty);
  assert.equal(peerEmpty.teaches.length, 0);
  assert.equal(peerEmpty.wants.length, 0);
  assert.equal(peerEmpty.matchScore, 0);
  assert.match(peerEmpty.matchExplanation || '', /has not added teaching or learning skills/i);
});

