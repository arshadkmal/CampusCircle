import mongoose from 'mongoose';
import { AppError } from '../middleware/error.middleware';
import { CircleStatus, ISkillCircle, SkillCircleModel } from '../models/SkillCircle.model';
import { UserModel } from '../models/User.model';
import { loadPublicProfileMap } from '../utils/profileHydrator';

export interface CreateCircleInput {
  title: string;
  targetSkill: string;
  learningGoal: string;
  description?: string;
  college?: string;
  focusSkills?: string[];
  location: string;
  scheduleSummary?: string;
  minMembers?: number;
  maxMembers?: number;
  isPrivate?: boolean;
}

/**
 * Pure state machine rule for Skill Circle lifecycle:
 * - Minimum 3 confirmed members activates a forming circle.
 * - Pending invitations NEVER count toward confirmed membership.
 * - Completed circles remain completed.
 */
export function computeCircleLifecycleStatus(
  currentStatus: CircleStatus,
  confirmedMembersCount: number,
  minMembers = 3,
): CircleStatus {
  if (currentStatus === 'completed') return 'completed';
  return confirmedMembersCount >= minMembers ? 'active' : 'forming';
}

export function isConfirmedMember(circle: Pick<ISkillCircle, 'members'>, userId: string): boolean {
  return circle.members.some((member) => member.user.toString() === userId);
}

export function hasPendingInvitation(
  circle: Pick<ISkillCircle, 'invitations'>,
  userId: string,
): boolean {
  return circle.invitations.some(
    (inv) => inv.user.toString() === userId && inv.status === 'pending',
  );
}

export async function createSkillCircle(
  ownerId: string,
  ownerCollege: string,
  input: CreateCircleInput,
) {
  const minMembers = input.minMembers ?? 3;
  const maxMembers = input.maxMembers ?? 6;
  if (minMembers < 3 || maxMembers > 6 || minMembers > maxMembers) {
    throw new AppError(
      400,
      'Skill Circles require a minimum of 3 and a maximum of 6 confirmed members.',
      'INVALID_CIRCLE_CAPACITY',
    );
  }

  const focusSkills = Array.from(
    new Set([input.targetSkill.trim(), ...(input.focusSkills ?? []).map((s) => s.trim())]),
  ).filter(Boolean);

  const created = await SkillCircleModel.create({
    owner: ownerId,
    title: input.title.trim(),
    targetSkill: input.targetSkill.trim(),
    focusSkills,
    learningGoal: input.learningGoal.trim(),
    description: input.description?.trim() ?? '',
    college: input.college?.trim() || ownerCollege || 'Microtek College',
    location: input.location.trim(),
    scheduleSummary: input.scheduleSummary?.trim() ?? '',
    minMembers,
    maxMembers,
    circleStatus: 'forming',
    isPrivate: input.isPrivate ?? true,
    members: [
      {
        user: new mongoose.Types.ObjectId(ownerId),
        role: 'owner',
        joinedAt: new Date(),
      },
    ],
    invitations: [],
    notes: [],
  });

  return getSkillCircleDetails(created._id.toString(), ownerId);
}

export async function listSkillCircles(
  userId: string,
  filters: { circleStatus?: CircleStatus; mineOnly?: boolean } = {},
) {
  const query: Record<string, unknown> = {};

  if (filters.mineOnly) {
    query.$or = [
      { 'members.user': userId },
      { invitations: { $elemMatch: { user: userId, status: 'pending' } } },
    ];
  } else {
    query.$or = [
      { isPrivate: false },
      { 'members.user': userId },
      { invitations: { $elemMatch: { user: userId, status: 'pending' } } },
    ];
  }

  if (filters.circleStatus) {
    query.circleStatus = filters.circleStatus;
  }

  const circles = await SkillCircleModel.find(query).sort({ updatedAt: -1 });
  const profileMap = await loadPublicProfileMap(
    circles.flatMap((c) => [
      c.owner,
      ...c.members.map((m) => m.user),
      ...c.invitations.filter((i) => i.status === 'pending').flatMap((i) => [i.user, i.invitedBy]),
    ]),
  );

  return circles.map((circle) => {
    const member = isConfirmedMember(circle, userId);
    const pendingInvite = hasPendingInvitation(circle, userId);
    const pendingInvitations = circle.invitations.filter((inv) => inv.status === 'pending');

    return {
      id: circle._id.toString(),
      title: circle.title,
      targetSkill: circle.targetSkill,
      learningGoal: circle.learningGoal,
      description: circle.description,
      college: circle.college,
      focusSkills: circle.focusSkills,
      location: circle.location,
      scheduleSummary: circle.scheduleSummary,
      circleStatus: circle.circleStatus,
      isPrivate: circle.isPrivate,
      minMembers: circle.minMembers,
      maxMembers: circle.maxMembers,
      confirmedCount: circle.members.length,
      pendingInvitationsCount: pendingInvitations.length,
      isMember: member,
      hasPendingInvitation: pendingInvite,
      owner: profileMap.get(circle.owner.toString()) ?? { id: circle.owner.toString() },
      members: circle.members.map((m) => ({
        user: profileMap.get(m.user.toString()) ?? { id: m.user.toString() },
        role: m.role,
        joinedAt: m.joinedAt,
      })),
      ...(member
        ? {
            invitations: pendingInvitations.map((inv) => ({
              user: profileMap.get(inv.user.toString()) ?? { id: inv.user.toString() },
              invitedBy: profileMap.get(inv.invitedBy.toString()) ?? {
                id: inv.invitedBy.toString(),
              },
              status: inv.status,
              invitedAt: inv.invitedAt,
            })),
          }
        : {}),
      createdAt: circle.createdAt,
      updatedAt: circle.updatedAt,
    };
  });
}

export async function getSkillCircleDetails(circleId: string, userId: string) {
  const circle = await SkillCircleModel.findById(circleId);
  if (!circle) {
    throw new AppError(404, 'Skill Circle not found.', 'NOT_FOUND');
  }

  const member = isConfirmedMember(circle, userId);
  const pendingInvite = hasPendingInvitation(circle, userId);

  if (circle.isPrivate && !member && !pendingInvite) {
    throw new AppError(
      403,
      'Only confirmed members or invited students can view this private Skill Circle.',
      'CIRCLE_ACCESS_DENIED',
    );
  }

  const profileMap = await loadPublicProfileMap([
    circle.owner,
    ...circle.members.map((m) => m.user),
    ...circle.invitations.flatMap((i) => [i.user, i.invitedBy]),
    ...circle.notes.map((n) => n.author),
  ]);

  const base = {
    id: circle._id.toString(),
    title: circle.title,
    targetSkill: circle.targetSkill,
    learningGoal: circle.learningGoal,
    description: circle.description,
    college: circle.college,
    focusSkills: circle.focusSkills,
    location: circle.location,
    scheduleSummary: circle.scheduleSummary,
    circleStatus: circle.circleStatus,
    isPrivate: circle.isPrivate,
    minMembers: circle.minMembers,
    maxMembers: circle.maxMembers,
    confirmedCount: circle.members.length,
    pendingInvitationsCount: circle.invitations.filter((i) => i.status === 'pending').length,
    isMember: member,
    hasPendingInvitation: pendingInvite,
    owner: profileMap.get(circle.owner.toString()) ?? { id: circle.owner.toString() },
    members: circle.members.map((m) => ({
      user: profileMap.get(m.user.toString()) ?? { id: m.user.toString() },
      role: m.role,
      joinedAt: m.joinedAt,
    })),
    createdAt: circle.createdAt,
    updatedAt: circle.updatedAt,
  };

  if (!member) {
    // Non-confirmed invitees do NOT see private notes or full invitation roster
    return base;
  }

  return {
    ...base,
    invitations: circle.invitations.map((inv) => ({
      user: profileMap.get(inv.user.toString()) ?? { id: inv.user.toString() },
      invitedBy: profileMap.get(inv.invitedBy.toString()) ?? { id: inv.invitedBy.toString() },
      status: inv.status,
      invitedAt: inv.invitedAt,
      respondedAt: inv.respondedAt,
    })),
    notes: circle.notes.map((n) => ({
      id: n._id?.toString(),
      author: profileMap.get(n.author.toString()) ?? { id: n.author.toString() },
      content: n.content,
      createdAt: n.createdAt,
    })),
  };
}

export async function inviteStudentToCircle(
  circleId: string,
  inviterId: string,
  targetUserId: string,
) {
  const circle = await SkillCircleModel.findById(circleId);
  if (!circle) {
    throw new AppError(404, 'Skill Circle not found.', 'NOT_FOUND');
  }

  if (!isConfirmedMember(circle, inviterId)) {
    throw new AppError(403, 'Only confirmed circle members can send invitations.', 'FORBIDDEN');
  }

  if (circle.circleStatus === 'completed') {
    throw new AppError(400, 'Cannot invite students to a completed Skill Circle.', 'CIRCLE_COMPLETED');
  }

  if (circle.members.length >= circle.maxMembers) {
    throw new AppError(
      400,
      `This Skill Circle has reached its maximum capacity of ${circle.maxMembers} confirmed members.`,
      'CIRCLE_FULL',
    );
  }

  const targetUser = await UserModel.findById(targetUserId).select('_id');
  if (!targetUser) {
    throw new AppError(404, 'Invited student not found.', 'NOT_FOUND');
  }

  if (isConfirmedMember(circle, targetUserId)) {
    throw new AppError(409, 'This student is already a confirmed member of the circle.', 'ALREADY_MEMBER');
  }

  if (hasPendingInvitation(circle, targetUserId)) {
    throw new AppError(409, 'This student already has a pending invitation.', 'ALREADY_INVITED');
  }

  circle.invitations.push({
    user: new mongoose.Types.ObjectId(targetUserId),
    invitedBy: new mongoose.Types.ObjectId(inviterId),
    status: 'pending',
    invitedAt: new Date(),
  });

  await circle.save();
  return getSkillCircleDetails(circleId, inviterId);
}

/**
 * Concurrency-safe invitation response using MongoDB conditional atomic updates.
 * Guarantees confirmed members can NEVER exceed maxMembers (<= 6) even under parallel accepts.
 */
export async function respondToCircleInvitation(
  circleId: string,
  actingUserId: string,
  decision: 'accepted' | 'declined',
) {
  const userObjId = new mongoose.Types.ObjectId(actingUserId);
  const now = new Date();

  if (decision === 'declined') {
    const updated = await SkillCircleModel.findOneAndUpdate(
      {
        _id: circleId,
        circleStatus: { $ne: 'completed' },
        invitations: { $elemMatch: { user: userObjId, status: 'pending' } },
      },
      {
        $set: {
          'invitations.$.status': 'declined',
          'invitations.$.respondedAt': now,
        },
      },
      { returnDocument: 'after' },
    );

    if (!updated) {
      const existing = await SkillCircleModel.findById(circleId);
      if (!existing) throw new AppError(404, 'Skill Circle not found.', 'NOT_FOUND');
      if (existing.circleStatus === 'completed') {
        throw new AppError(400, 'This Skill Circle has already been completed.', 'CIRCLE_COMPLETED');
      }
      throw new AppError(
        404,
        'No pending invitation found for your account in this circle.',
        'INVITATION_NOT_FOUND',
      );
    }

    return {
      circleId: updated._id.toString(),
      decision: 'declined',
      circleStatus: updated.circleStatus,
      confirmedCount: updated.members.length,
    };
  }

  // Single atomic MongoDB pipeline update: marks invitation accepted, adds confirmed member,
  // enforces capacity (< maxMembers), AND transitions forming -> active at >= minMembers in ONE write.
  const acceptedCircle = await SkillCircleModel.findOneAndUpdate(
    {
      _id: circleId,
      circleStatus: { $ne: 'completed' },
      'members.user': { $ne: userObjId },
      invitations: { $elemMatch: { user: userObjId, status: 'pending' } },
      $expr: { $lt: [{ $size: '$members' }, '$maxMembers'] },
    },
    [
      {
        $set: {
          invitations: {
            $map: {
              input: '$invitations',
              as: 'inv',
              in: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$$inv.user', userObjId] },
                      { $eq: ['$$inv.status', 'pending'] },
                    ],
                  },
                  {
                    $mergeObjects: ['$$inv', { status: 'accepted', respondedAt: now }],
                  },
                  '$$inv',
                ],
              },
            },
          },
          members: {
            $concatArrays: [
              '$members',
              [
                {
                  user: userObjId,
                  role: 'member',
                  joinedAt: now,
                },
              ],
            ],
          },
        },
      },
      {
        $set: {
          circleStatus: {
            $cond: [
              {
                $and: [
                  { $eq: ['$circleStatus', 'forming'] },
                  { $gte: [{ $size: '$members' }, '$minMembers'] },
                ],
              },
              'active',
              '$circleStatus',
            ],
          },
        },
      },
    ],
    { returnDocument: 'after', updatePipeline: true },
  );

  if (!acceptedCircle) {
    const existing = await SkillCircleModel.findById(circleId);
    if (!existing) throw new AppError(404, 'Skill Circle not found.', 'NOT_FOUND');
    if (existing.circleStatus === 'completed') {
      throw new AppError(400, 'This Skill Circle has already been completed.', 'CIRCLE_COMPLETED');
    }
    if (isConfirmedMember(existing, actingUserId)) {
      throw new AppError(409, 'You are already a confirmed member of this circle.', 'ALREADY_MEMBER');
    }
    if (!hasPendingInvitation(existing, actingUserId)) {
      throw new AppError(
        404,
        'No pending invitation found for your account in this circle.',
        'INVITATION_NOT_FOUND',
      );
    }
    if (existing.members.length >= existing.maxMembers) {
      throw new AppError(
        409,
        `Cannot join: this Skill Circle is already full (${existing.maxMembers}/${existing.maxMembers} confirmed members).`,
        'CIRCLE_FULL',
      );
    }
    throw new AppError(409, 'Could not accept invitation due to concurrent update.', 'CONFLICT');
  }

  return getSkillCircleDetails(circleId, actingUserId);
}

/**
 * Concurrency-safe direct join for non-private (open) Skill Circles.
 * Private circles strictly require an explicit invitation.
 * Performs membership addition, pending invite acceptance, and forming -> active activation atomically.
 */
export async function joinPublicSkillCircle(circleId: string, actingUserId: string) {
  const userObjId = new mongoose.Types.ObjectId(actingUserId);
  const now = new Date();

  const joinedCircle = await SkillCircleModel.findOneAndUpdate(
    {
      _id: circleId,
      isPrivate: false,
      circleStatus: { $ne: 'completed' },
      'members.user': { $ne: userObjId },
      $expr: { $lt: [{ $size: '$members' }, '$maxMembers'] },
    },
    [
      {
        $set: {
          invitations: {
            $map: {
              input: '$invitations',
              as: 'inv',
              in: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$$inv.user', userObjId] },
                      { $eq: ['$$inv.status', 'pending'] },
                    ],
                  },
                  {
                    $mergeObjects: ['$$inv', { status: 'accepted', respondedAt: now }],
                  },
                  '$$inv',
                ],
              },
            },
          },
          members: {
            $concatArrays: [
              '$members',
              [
                {
                  user: userObjId,
                  role: 'member',
                  joinedAt: now,
                },
              ],
            ],
          },
        },
      },
      {
        $set: {
          circleStatus: {
            $cond: [
              {
                $and: [
                  { $eq: ['$circleStatus', 'forming'] },
                  { $gte: [{ $size: '$members' }, '$minMembers'] },
                ],
              },
              'active',
              '$circleStatus',
            ],
          },
        },
      },
    ],
    { returnDocument: 'after', updatePipeline: true },
  );

  if (!joinedCircle) {
    const existing = await SkillCircleModel.findById(circleId);
    if (!existing) throw new AppError(404, 'Skill Circle not found.', 'NOT_FOUND');
    if (existing.isPrivate) {
      throw new AppError(
        403,
        'This Skill Circle is private. Ask a confirmed member to send you an invitation.',
        'INVITATION_REQUIRED',
      );
    }
    if (existing.circleStatus === 'completed') {
      throw new AppError(400, 'Cannot join a completed Skill Circle.', 'CIRCLE_COMPLETED');
    }
    if (isConfirmedMember(existing, actingUserId)) {
      throw new AppError(409, 'You are already a confirmed member of this circle.', 'ALREADY_MEMBER');
    }
    if (existing.members.length >= existing.maxMembers) {
      throw new AppError(
        409,
        `Cannot join: this Skill Circle is already full (${existing.maxMembers}/${existing.maxMembers} confirmed members).`,
        'CIRCLE_FULL',
      );
    }
    throw new AppError(409, 'Could not join Skill Circle due to concurrent update.', 'CONFLICT');
  }

  return getSkillCircleDetails(circleId, actingUserId);
}

export async function leaveSkillCircle(circleId: string, actingUserId: string) {
  const circle = await SkillCircleModel.findById(circleId);
  if (!circle) {
    throw new AppError(404, 'Skill Circle not found.', 'NOT_FOUND');
  }

  if (!isConfirmedMember(circle, actingUserId)) {
    throw new AppError(400, 'You are not a confirmed member of this Skill Circle.', 'NOT_MEMBER');
  }

  if (circle.members.length === 1) {
    throw new AppError(
      400,
      'You are the sole remaining member. Mark the circle completed or invite another student first.',
      'LAST_MEMBER',
    );
  }

  circle.members = circle.members.filter((m) => m.user.toString() !== actingUserId);

  if (!circle.members.some((m) => m.role === 'owner') && circle.members.length > 0) {
    circle.members[0].role = 'owner';
    circle.owner = circle.members[0].user;
  }

  circle.circleStatus = computeCircleLifecycleStatus(
    circle.circleStatus,
    circle.members.length,
    circle.minMembers,
  );

  await circle.save();
  return {
    circleId: circle._id.toString(),
    confirmedCount: circle.members.length,
    circleStatus: circle.circleStatus,
  };
}

export async function completeSkillCircle(circleId: string, actingUserId: string) {
  const circle = await SkillCircleModel.findById(circleId);
  if (!circle) {
    throw new AppError(404, 'Skill Circle not found.', 'NOT_FOUND');
  }

  const member = circle.members.find((m) => m.user.toString() === actingUserId);
  const isOwner = circle.owner.toString() === actingUserId || member?.role === 'owner';

  if (!isOwner) {
    throw new AppError(403, 'Only the circle owner can mark this circle completed.', 'FORBIDDEN');
  }

  if (circle.circleStatus === 'forming') {
    throw new AppError(
      400,
      `A Skill Circle must reach active status (at least ${circle.minMembers} confirmed members) before completion.`,
      'INVALID_STATUS_TRANSITION',
    );
  }

  circle.circleStatus = 'completed';
  await circle.save();
  return getSkillCircleDetails(circleId, actingUserId);
}

export async function addCircleNote(circleId: string, authorId: string, content: string) {
  const circle = await SkillCircleModel.findById(circleId);
  if (!circle) {
    throw new AppError(404, 'Skill Circle not found.', 'NOT_FOUND');
  }

  if (!isConfirmedMember(circle, authorId)) {
    throw new AppError(
      403,
      'Only confirmed members can post notes to a Skill Circle.',
      'FORBIDDEN',
    );
  }

  circle.notes.unshift({
    author: new mongoose.Types.ObjectId(authorId),
    content: content.trim(),
    createdAt: new Date(),
  });
  await circle.save();

  return getSkillCircleDetails(circleId, authorId);
}
