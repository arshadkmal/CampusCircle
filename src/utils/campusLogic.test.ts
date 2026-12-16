import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_STATE } from '../data/initialData';
import { adaptDiscoveredAndMatchedPeers } from '../services/adapters';
import {
  calculateAverageRating,
  calculateProfileCompletion,
  calculateTrackPercent,
  computeCircleAfterMembershipToggle,
  filterAndSortPeers,
  filterCircles,
  validateCircleForm,
  validateFeedbackForm,
  validateLoginForm,
  validateRegisterForm,
  validateSessionForm,
  validateSkillForm,
} from './campusLogic';

test('calculateProfileCompletion returns 85% initially and 100% when Friday availability is added', () => {
  const initial = calculateProfileCompletion(
    INITIAL_STATE.profile,
    INITIAL_STATE.teachSkills,
    INITIAL_STATE.learnSkills,
  );
  assert.equal(initial.percent, 85);
  assert.match(initial.nextPrompt, /Friday availability/i);

  const updatedProfile = {
    ...INITIAL_STATE.profile,
    availability: INITIAL_STATE.profile.availability.map((slot) =>
      slot.day === 'Fri' ? { ...slot, afternoon: true } : slot,
    ),
  };
  const complete = calculateProfileCompletion(
    updatedProfile,
    INITIAL_STATE.teachSkills,
    INITIAL_STATE.learnSkills,
  );
  assert.equal(complete.percent, 100);
});

test('filterAndSortPeers filters by query, skill, level, and sorts accurately', () => {
  const reactPeers = filterAndSortPeers(INITIAL_STATE.peers, {
    query: '',
    skillFilter: 'React',
    levelFilter: 'Advanced',
    dayFilter: 'All',
    sortBy: 'match',
  });
  assert.equal(reactPeers.length, 1);
  assert.equal(reactPeers[0].name, 'Ananya Verma');

  const byRating = filterAndSortPeers(INITIAL_STATE.peers, {
    query: '',
    skillFilter: 'All',
    levelFilter: 'All',
    dayFilter: 'All',
    sortBy: 'rating',
  });
  assert.equal(byRating[0].name, 'Priya Singh');
  assert.equal(byRating[0].rating, 5.0);
});

test('filterCircles filters by status and search text', () => {
  const forming = filterCircles(INITIAL_STATE.circles, '', 'Forming');
  assert.equal(forming.length, 2);

  const sqlSearch = filterCircles(INITIAL_STATE.circles, 'DBMS', 'All');
  assert.equal(sqlSearch.length, 1);
  assert.equal(sqlSearch[0].id, 'circle-sql');
});

test('calculateTrackPercent computes rounded milestone completion', () => {
  assert.equal(calculateTrackPercent([]), 0);
  assert.equal(
    calculateTrackPercent([
      { id: '1', label: 'A', done: true },
      { id: '2', label: 'B', done: true },
      { id: '3', label: 'C', done: false },
      { id: '4', label: 'D', done: false },
    ]),
    50,
  );
});

test('computeCircleAfterMembershipToggle joins and activates forming circles at threshold', () => {
  const formingCircle = INITIAL_STATE.circles.find((c) => c.id === 'circle-speaking')!;
  const afterJoin = computeCircleAfterMembershipToggle(formingCircle, 'Aarav Sharma');
  assert.equal(afterJoin.joined, true);
  assert.equal(afterJoin.confirmedCount, 4);
  assert.equal(afterJoin.status, 'Active');

  const afterLeave = computeCircleAfterMembershipToggle(afterJoin, 'Aarav Sharma');
  assert.equal(afterLeave.joined, false);
  assert.equal(afterLeave.confirmedCount, 3);
});

test('calculateAverageRating averages received reviews only and defaults to 0 when empty', () => {
  const avg = calculateAverageRating(INITIAL_STATE.feedbackEntries);
  assert.equal(avg, 4.9);
  assert.equal(calculateAverageRating([]), 0);
});

test('form validators reject invalid input and accept valid input', () => {
  const badLogin = validateLoginForm('not-an-email', '123');
  assert.ok(badLogin.email);
  assert.ok(badLogin.password);
  assert.deepEqual(validateLoginForm('aarav.sharma@microtek.edu.in', 'secret123'), {});

  const badReg = validateRegisterForm({
    name: 'A',
    email: 'bad',
    major: '',
    year: '',
    password: '123',
    confirmPassword: '456',
  });
  assert.ok(badReg.name && badReg.email && badReg.major && badReg.confirmPassword);

  const dupSkill = validateSkillForm({ name: 'Python', category: 'Programming' }, INITIAL_STATE.teachSkills);
  assert.ok(dupSkill.name);
  assert.deepEqual(
    validateSkillForm({ name: 'Docker', category: 'Developer Tools' }, INITIAL_STATE.teachSkills),
    {},
  );

  const badCircle = validateCircleForm({
    name: 'AI',
    goal: 'Short',
    maxMembers: 2,
    location: '',
    focusSkillsRaw: '',
  });
  assert.ok(badCircle.name && badCircle.goal && badCircle.maxMembers && badCircle.location && badCircle.focusSkillsRaw);

  const tooLargeCircle = validateCircleForm({
    name: 'React Study Group',
    goal: 'Build React components together over four weekly sessions',
    maxMembers: 8,
    location: 'Computer Lab 2',
    focusSkillsRaw: 'React, TypeScript',
  });
  assert.ok(tooLargeCircle.maxMembers);

  const badSession = validateSessionForm({
    title: 'Hi',
    partnerOrCircle: '',
    dateLabel: '',
    timeRange: '',
    location: '',
    durationHours: 10,
  });
  assert.ok(badSession.title && badSession.partnerOrCircle && badSession.durationHours);

  const badFeedback = validateFeedbackForm({
    sessionTitle: '',
    rating: 0,
    comment: 'Too short',
  });
  assert.ok(badFeedback.sessionTitle && badFeedback.rating && badFeedback.comment);
});

test('adaptDiscoveredAndMatchedPeers maps full teach/learn skills, proficiency, matched exchanges, honest empty explanations, and excludes self', () => {
  const peers = adaptDiscoveredAndMatchedPeers(
    [
      {
        id: 'self-user',
        name: 'Self User',
        college: 'Microtek College',
        course: 'BCA',
        academicYear: '3rd Year',
        bio: '',
        availability: [],
        profileImage: '',
        preferredMode: 'In-person & Hybrid',
        averageRating: 5,
        ratingsCount: 1,
        sessionsCompleted: 1,
        skills: { teach: [], learn: [] },
        connection: null,
      },
      {
        id: 'student-b',
        name: 'Student B',
        college: 'Microtek College',
        course: 'BCA',
        academicYear: '2nd Year',
        bio: 'Frontend mentor',
        availability: [{ day: 'Mon', morning: false, afternoon: true, evening: false }],
        profileImage: '',
        preferredMode: 'In-person & Hybrid',
        averageRating: 4.8,
        ratingsCount: 3,
        sessionsCompleted: 4,
        skills: {
          teach: [
            { id: 's1', name: 'React', category: 'Frontend', type: 'teach', proficiency: 'Advanced' },
            { id: 's2', name: 'JavaScript', category: 'Programming', type: 'teach', proficiency: 'Intermediate' },
          ],
          learn: [
            { id: 's3', name: 'C++', category: 'Programming', type: 'learn', proficiency: 'Beginner' },
            { id: 's4', name: 'Python', category: 'Programming', type: 'learn', proficiency: 'Beginner' },
          ],
        },
        connection: null,
      },
      {
        id: 'student-empty',
        name: 'Empty Skills Peer',
        college: 'Microtek College',
        course: 'MCA',
        academicYear: '1st Year',
        bio: '',
        availability: [],
        profileImage: '',
        preferredMode: 'In-person & Hybrid',
        averageRating: 0,
        ratingsCount: 0,
        sessionsCompleted: 0,
        skills: { teach: [], learn: [] },
        connection: null,
      },
    ],
    [
      {
        student: {
          id: 'student-b',
          name: 'Student B',
          college: 'Microtek College',
          course: 'BCA',
          academicYear: '2nd Year',
          bio: 'Frontend mentor',
          availability: [{ day: 'Mon', morning: false, afternoon: true, evening: false }],
          profileImage: '',
          preferredMode: 'In-person & Hybrid',
          averageRating: 4.8,
          ratingsCount: 3,
          sessionsCompleted: 4,
          skills: {
            teach: [
              { id: 's1', name: 'React', category: 'Frontend', type: 'teach', proficiency: 'Advanced' },
              { id: 's2', name: 'JavaScript', category: 'Programming', type: 'teach', proficiency: 'Intermediate' },
            ],
            learn: [
              { id: 's3', name: 'C++', category: 'Programming', type: 'learn', proficiency: 'Beginner' },
              { id: 's4', name: 'Python', category: 'Programming', type: 'learn', proficiency: 'Beginner' },
            ],
          },
          connection: null,
        },
        match: {
          studentId: 'student-b',
          score: 82,
          isReciprocal: true,
          sameCollege: true,
          overlappingSlots: ['Mon Afternoon'],
          matchedSkills: {
            theyTeachYouWant: [{ skill: 'React', studentLevel: 'Beginner', peerLevel: 'Advanced' }],
            youTeachTheyWant: [{ skill: 'C++', studentLevel: 'Intermediate', peerLevel: 'Beginner' }],
          },
          explanation: 'Reciprocal React/C++ exchange.',
          reasons: [],
        },
      },
    ],
    [],
    'self-user',
  );

  assert.equal(peers.length, 2, 'Self must be excluded');
  assert.equal(peers[0].id, 'student-b');
  assert.equal(peers[0].matchScore, 82);
  assert.equal(peers[0].isReciprocal, true);
  assert.deepEqual(
    peers[0].teaches.map((t) => `${t.name}:${t.level}`),
    ['React:Advanced', 'JavaScript:Intermediate'],
  );
  assert.deepEqual(
    peers[0].wants.map((w) => `${w.name}:${w.level}`),
    ['C++:Beginner', 'Python:Beginner'],
  );
  assert.equal(peers[0].matchedTheyTeachYouWant?.[0].skill, 'React');
  assert.equal(peers[0].matchedYouTeachTheyWant?.[0].skill, 'C++');

  assert.equal(peers[1].id, 'student-empty');
  assert.equal(peers[1].matchScore, 0);
  assert.equal(peers[1].teaches.length, 0);
  assert.equal(peers[1].wants.length, 0);
  assert.match(peers[1].matchExplanation || '', /has not added teaching or learning skills/i);
});

