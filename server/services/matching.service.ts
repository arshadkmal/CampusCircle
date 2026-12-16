import mongoose from 'mongoose';
import { AppError } from '../middleware/error.middleware';
import { ConnectionModel } from '../models/Connection.model';
import { IAvailabilitySlot, IProfile, ProfileModel } from '../models/Profile.model';
import { SkillModel, SkillProficiency, SkillType } from '../models/Skill.model';
import { formatPublicProfile } from './auth.service';
import { formatPublicSkill } from './skill.service';

export interface MatchSkillDTO {
  id?: string;
  name: string;
  normalizedName: string;
  category: string;
  type: SkillType;
  proficiency: SkillProficiency;
  description?: string;
}

export interface MatchStudentDTO {
  id: string;
  name: string;
  college: string;
  course: string;
  academicYear: string;
  bio: string;
  availability: IAvailabilitySlot[];
  profileImage: string;
  preferredMode: string;
  averageRating: number;
  ratingsCount: number;
  sessionsCompleted: number;
  skills: MatchSkillDTO[];
}

export interface MatchReason {
  factor:
    | 'skill_match'
    | 'proficiency_suitability'
    | 'reciprocal_exchange'
    | 'availability_overlap'
    | 'same_college';
  points: number;
  detail: string;
}

export interface MatchRecommendation {
  studentId: string;
  score: number;
  isReciprocal: boolean;
  sameCollege: boolean;
  overlappingSlots: string[];
  matchedSkills: {
    theyTeachYouWant: Array<{
      skill: string;
      studentLevel: SkillProficiency;
      peerLevel: SkillProficiency;
    }>;
    youTeachTheyWant: Array<{
      skill: string;
      studentLevel: SkillProficiency;
      peerLevel: SkillProficiency;
    }>;
  };
  explanation: string;
  reasons: MatchReason[];
}

const PROFICIENCY_RANK: Record<SkillProficiency, number> = {
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3,
};

const SKILL_CANONICAL_ALIASES: Record<string, string> = {
  'react.js': 'react',
  reactjs: 'react',
  'react js': 'react',
  'node.js': 'node.js',
  nodejs: 'node.js',
  'node js': 'node.js',
  'express.js': 'express',
  expressjs: 'express',
  js: 'javascript',
  javascript: 'javascript',
  ts: 'typescript',
  typescript: 'typescript',
  cpp: 'c++',
  'c++': 'c++',
  csharp: 'c#',
  'c#': 'c#',
  python3: 'python',
  'python 3': 'python',
  html5: 'html',
  css3: 'css',
  mongo: 'mongodb',
  mongodb: 'mongodb',
  postgres: 'postgresql',
  postgresql: 'postgresql',
  'git and github': 'git & github',
  'git / github': 'git & github',
  'git/github': 'git & github',
  'git & github': 'git & github',
  'data structures & algorithms': 'dsa',
  'data structures and algorithms': 'dsa',
  dsa: 'dsa',
};

export function normalizeCanonicalSkillName(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/\s+/g, ' ');
  return SKILL_CANONICAL_ALIASES[cleaned] ?? cleaned;
}

function extractSkillKeys(raw: string): string[] {
  const canonical = normalizeCanonicalSkillName(raw);
  const keys = new Set<string>();
  if (canonical) keys.add(canonical);

  // Split compound skills like "Git & GitHub" or "HTML / CSS" into exact component tokens
  if (/[&/,]|\band\b/.test(canonical)) {
    const parts = canonical
      .split(/\s*(?:&|\/|,|\band\b)\s*/i)
      .map((part) => normalizeCanonicalSkillName(part))
      .filter((part) => part.length >= 2);
    for (const part of parts) {
      keys.add(part);
    }
  }
  return Array.from(keys);
}

export function doSkillsMatch(skillNameA: string, skillNameB: string): boolean {
  const keysA = extractSkillKeys(skillNameA);
  if (keysA.length === 0) return false;
  const keysB = new Set(extractSkillKeys(skillNameB));
  return keysA.some((k) => keysB.has(k));
}

export function isSameCollege(collegeA: string, collegeB: string): boolean {
  const normA = collegeA.trim().toLowerCase().replace(/\s+/g, ' ');
  const normB = collegeB.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!normA || !normB) return false;
  if (normA === normB) return true;
  const shorter = normA.length <= normB.length ? normA : normB;
  const longer = normA.length <= normB.length ? normB : normA;
  return shorter.length >= 10 && (longer.startsWith(`${shorter} `) || longer.startsWith(`${shorter},`));
}

export function findOverlappingAvailability(
  slotsA: IAvailabilitySlot[],
  slotsB: IAvailabilitySlot[],
): string[] {
  const byDayB = new Map<string, IAvailabilitySlot>();
  for (const slot of slotsB) {
    byDayB.set(slot.day, slot);
  }

  const overlaps: string[] = [];
  const periods: Array<{ key: 'morning' | 'afternoon' | 'evening'; label: string }> = [
    { key: 'morning', label: 'Morning' },
    { key: 'afternoon', label: 'Afternoon' },
    { key: 'evening', label: 'Evening' },
  ];

  for (const slotA of slotsA) {
    const slotB = byDayB.get(slotA.day);
    if (!slotB) continue;
    for (const period of periods) {
      if (slotA[period.key] && slotB[period.key]) {
        overlaps.push(`${slotA.day} ${period.label}`);
      }
    }
  }
  return overlaps;
}

export function evaluateStudentMatch(
  student: MatchStudentDTO,
  candidate: MatchStudentDTO,
): MatchRecommendation | null {
  if (student.id === candidate.id) return null;

  const studentLearn = student.skills.filter((s) => s.type === 'learn');
  const studentTeach = student.skills.filter((s) => s.type === 'teach');
  const candidateTeach = candidate.skills.filter((s) => s.type === 'teach');
  const candidateLearn = candidate.skills.filter((s) => s.type === 'learn');

  const theyTeachYouWant: MatchRecommendation['matchedSkills']['theyTeachYouWant'] = [];
  const seenLearnMatches = new Set<string>();
  for (const want of studentLearn) {
    const wantKey = want.normalizedName || want.name;
    const taught = candidateTeach.find((t) => doSkillsMatch(t.normalizedName || t.name, wantKey));
    if (taught) {
      const dedupeKey = normalizeCanonicalSkillName(taught.name);
      if (!seenLearnMatches.has(dedupeKey)) {
        seenLearnMatches.add(dedupeKey);
        theyTeachYouWant.push({
          skill: taught.name,
          studentLevel: want.proficiency,
          peerLevel: taught.proficiency,
        });
      }
    }
  }

  const youTeachTheyWant: MatchRecommendation['matchedSkills']['youTeachTheyWant'] = [];
  const seenTeachMatches = new Set<string>();
  for (const teach of studentTeach) {
    const teachKey = teach.normalizedName || teach.name;
    const wanted = candidateLearn.find((w) => doSkillsMatch(w.normalizedName || w.name, teachKey));
    if (wanted) {
      const dedupeKey = normalizeCanonicalSkillName(teach.name);
      if (!seenTeachMatches.has(dedupeKey)) {
        seenTeachMatches.add(dedupeKey);
        youTeachTheyWant.push({
          skill: teach.name,
          studentLevel: teach.proficiency,
          peerLevel: wanted.proficiency,
        });
      }
    }
  }

  if (theyTeachYouWant.length === 0 && youTeachTheyWant.length === 0) {
    return null;
  }

  let score = 0;
  const reasons: MatchReason[] = [];

  if (theyTeachYouWant.length > 0) {
    const skillPoints = Math.min(48, 36 + (theyTeachYouWant.length - 1) * 12);
    score += skillPoints;
    const skillList = theyTeachYouWant.map((p) => `${p.skill} (${p.peerLevel})`).join(', ');
    reasons.push({
      factor: 'skill_match',
      points: skillPoints,
      detail: `You want to learn ${theyTeachYouWant.map((p) => p.skill).join(', ')}, and ${candidate.name} can teach ${skillList}.`,
    });

    let bestSuitabilityPoints = 0;
    let suitabilityDetail = '';
    for (const pair of theyTeachYouWant) {
      const gap = PROFICIENCY_RANK[pair.peerLevel] - PROFICIENCY_RANK[pair.studentLevel];
      if (gap >= 2) {
        bestSuitabilityPoints = Math.max(bestSuitabilityPoints, 12);
        suitabilityDetail = `${candidate.name} teaches ${pair.skill} at ${pair.peerLevel} level, ideal for your ${pair.studentLevel} goal.`;
      } else if (gap === 1) {
        if (bestSuitabilityPoints < 9) {
          bestSuitabilityPoints = 9;
          suitabilityDetail = `${candidate.name} teaches ${pair.skill} at ${pair.peerLevel} level, a strong step up from ${pair.studentLevel}.`;
        }
      } else if (gap === 0 && pair.peerLevel !== 'Beginner') {
        if (bestSuitabilityPoints < 5) {
          bestSuitabilityPoints = 5;
          suitabilityDetail = `Both of you work at ${pair.peerLevel} level in ${pair.skill} for peer co-practice.`;
        }
      }
    }

    if (bestSuitabilityPoints > 0) {
      score += bestSuitabilityPoints;
      reasons.push({
        factor: 'proficiency_suitability',
        points: bestSuitabilityPoints,
        detail: suitabilityDetail,
      });
    }
  } else {
    const mentorPoints = Math.min(34, 24 + (youTeachTheyWant.length - 1) * 10);
    score += mentorPoints;
    const teachList = youTeachTheyWant.map((p) => `${p.skill} (${p.studentLevel})`).join(', ');
    reasons.push({
      factor: 'skill_match',
      points: mentorPoints,
      detail: `You can teach ${teachList}, which ${candidate.name} wants to learn.`,
    });

    let bestSuitabilityPoints = 0;
    let suitabilityDetail = '';
    for (const pair of youTeachTheyWant) {
      const gap = PROFICIENCY_RANK[pair.studentLevel] - PROFICIENCY_RANK[pair.peerLevel];
      if (gap >= 2) {
        bestSuitabilityPoints = Math.max(bestSuitabilityPoints, 10);
        suitabilityDetail = `Your ${pair.studentLevel} level in ${pair.skill} is ideal for ${candidate.name}'s ${pair.peerLevel} goal.`;
      } else if (gap === 1) {
        if (bestSuitabilityPoints < 7) {
          bestSuitabilityPoints = 7;
          suitabilityDetail = `Your ${pair.studentLevel} level in ${pair.skill} is a helpful step ahead of ${candidate.name}'s ${pair.peerLevel} goal.`;
        }
      } else if (gap === 0 && pair.studentLevel !== 'Beginner') {
        if (bestSuitabilityPoints < 4) {
          bestSuitabilityPoints = 4;
          suitabilityDetail = `Both of you are at ${pair.studentLevel} level in ${pair.skill} for peer practice.`;
        }
      }
    }

    if (bestSuitabilityPoints > 0) {
      score += bestSuitabilityPoints;
      reasons.push({
        factor: 'proficiency_suitability',
        points: bestSuitabilityPoints,
        detail: suitabilityDetail,
      });
    }
  }

  const isReciprocal = theyTeachYouWant.length > 0 && youTeachTheyWant.length > 0;
  if (isReciprocal) {
    const reciprocalPoints = Math.min(25, 19 + (youTeachTheyWant.length - 1) * 6);
    score += reciprocalPoints;
    const teachList = youTeachTheyWant.map((p) => `${p.skill} (${p.studentLevel})`).join(', ');
    reasons.push({
      factor: 'reciprocal_exchange',
      points: reciprocalPoints,
      detail: `Reciprocal exchange: you can teach ${teachList}, which ${candidate.name} wants to learn.`,
    });
  }

  const overlappingSlots = findOverlappingAvailability(student.availability, candidate.availability);
  if (overlappingSlots.length > 0) {
    const availPoints = Math.min(15, overlappingSlots.length * 5);
    score += availPoints;
    const preview = overlappingSlots.slice(0, 3).join(', ');
    reasons.push({
      factor: 'availability_overlap',
      points: availPoints,
      detail: `${overlappingSlots.length} overlapping campus time slot${overlappingSlots.length > 1 ? 's' : ''}: ${preview}.`,
    });
  }

  const sameCollege = isSameCollege(student.college, candidate.college);
  if (sameCollege) {
    score += 10;
    reasons.push({
      factor: 'same_college',
      points: 10,
      detail: `Same campus community (${candidate.college}).`,
    });
  }

  const finalScore = Math.min(100, Math.round(score));
  const explanation = reasons.map((r) => r.detail).join(' ');

  return {
    studentId: candidate.id,
    score: finalScore,
    isReciprocal,
    sameCollege,
    overlappingSlots,
    matchedSkills: {
      theyTeachYouWant,
      youTeachTheyWant,
    },
    explanation,
    reasons,
  };
}

export function rankStudentMatches(
  student: MatchStudentDTO,
  candidates: MatchStudentDTO[],
  options: { limit?: number; sameCollegeOnly?: boolean } = {},
): Array<{ candidate: MatchStudentDTO; match: MatchRecommendation }> {
  const results: Array<{ candidate: MatchStudentDTO; match: MatchRecommendation }> = [];

  for (const candidate of candidates) {
    if (options.sameCollegeOnly && !isSameCollege(candidate.college, student.college)) {
      continue;
    }
    const match = evaluateStudentMatch(student, candidate);
    if (match) {
      results.push({ candidate, match });
    }
  }

  results.sort((a, b) => {
    if (b.match.score !== a.match.score) return b.match.score - a.match.score;
    if (a.match.isReciprocal !== b.match.isReciprocal) return a.match.isReciprocal ? -1 : 1;
    return b.candidate.averageRating - a.candidate.averageRating;
  });

  return options.limit ? results.slice(0, options.limit) : results;
}

export async function getRecommendationsForStudent(
  userId: string,
  options: { limit?: number; sameCollegeOnly?: boolean } = {},
) {
  const currentProfile = await ProfileModel.findOne({ user: userId });
  if (!currentProfile) {
    throw new AppError(404, 'Student profile not found.', 'NOT_FOUND');
  }

  const candidateFilter: Record<string, unknown> = {
    user: { $ne: new mongoose.Types.ObjectId(userId) },
    publicDirectory: true,
  };

  const candidateProfiles = await ProfileModel.find(candidateFilter);
  const relevantUserIds = [
    new mongoose.Types.ObjectId(userId),
    ...candidateProfiles.map((p) => p.user),
  ];

  const [allSkills, connections] = await Promise.all([
    SkillModel.find({ user: { $in: relevantUserIds } })
      .sort({ createdAt: -1 })
      .lean(),
    ConnectionModel.find({
      status: { $in: ['pending', 'accepted'] },
      $or: [{ sender: userId }, { receiver: userId }],
    }).lean(),
  ]);

  const skillsByUser = new Map<string, MatchSkillDTO[]>();
  for (const s of allSkills) {
    const uid = s.user.toString();
    const list = skillsByUser.get(uid) ?? [];
    list.push({
      id: s._id.toString(),
      name: s.name,
      normalizedName: (s.normalizedName || s.name || '').trim().toLowerCase(),
      category: s.category,
      type: s.type,
      proficiency: s.proficiency,
      description: s.description ?? '',
    });
    skillsByUser.set(uid, list);
  }

  const toDTO = (p: IProfile): MatchStudentDTO => ({
    id: p.user.toString(),
    name: p.name,
    college: p.college,
    course: p.course,
    academicYear: p.academicYear,
    bio: p.bio,
    availability: p.availability,
    profileImage: p.profileImage,
    preferredMode: p.preferredMode,
    averageRating: p.averageRating,
    ratingsCount: p.ratingsCount,
    sessionsCompleted: p.sessionsCompleted,
    skills: skillsByUser.get(p.user.toString()) ?? [],
  });

  const currentDTO = toDTO(currentProfile);
  const candidateDTOs = candidateProfiles.map(toDTO);
  const ranked = rankStudentMatches(currentDTO, candidateDTOs, options);

  const connectionByUser = new Map<string, { id: string; status: string; direction: string }>();
  for (const conn of connections) {
    const isSender = conn.sender.toString() === userId;
    const otherId = isSender ? conn.receiver.toString() : conn.sender.toString();
    connectionByUser.set(otherId, {
      id: conn._id.toString(),
      status: conn.status,
      direction: isSender ? 'outgoing' : 'incoming',
    });
  }

  const profileMap = new Map(candidateProfiles.map((p) => [p.user.toString(), p]));

  return ranked.map(({ candidate, match }) => {
    const rawProfile = profileMap.get(candidate.id)!;
    return {
      student: {
        ...formatPublicProfile(rawProfile),
        skills: {
          teach: candidate.skills.filter((s) => s.type === 'teach').map(formatPublicSkill),
          learn: candidate.skills.filter((s) => s.type === 'learn').map(formatPublicSkill),
        },
        connection: connectionByUser.get(candidate.id) ?? null,
      },
      match,
    };
  });
}
