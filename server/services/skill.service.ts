import { AppError } from '../middleware/error.middleware';
import { ISkill, SkillModel, SkillProficiency, SkillType } from '../models/Skill.model';

export interface CreateSkillInput {
  name: string;
  category: string;
  type: SkillType;
  proficiency: SkillProficiency;
  description?: string;
}

export interface UpdateSkillInput {
  name?: string;
  category?: string;
  type?: SkillType;
  proficiency?: SkillProficiency;
  description?: string;
}

export interface PublicSkillDTO {
  id: string;
  name: string;
  category: string;
  type: SkillType;
  proficiency: SkillProficiency;
  description: string;
}

export function formatPublicSkill(
  skill: Pick<ISkill, 'name' | 'category' | 'type' | 'proficiency'> & {
    _id?: { toString(): string } | string;
    id?: string;
    description?: string;
  },
): PublicSkillDTO {
  return {
    id: skill.id ?? (skill._id ? skill._id.toString() : ''),
    name: skill.name,
    category: skill.category,
    type: skill.type,
    proficiency: skill.proficiency,
    description: skill.description ?? '',
  };
}

export async function listUserSkills(userId: string, type?: SkillType): Promise<ISkill[]> {
  const filter: Record<string, unknown> = { user: userId };
  if (type) filter.type = type;
  return SkillModel.find(filter).sort({ createdAt: -1 });
}

export async function createSkill(userId: string, input: CreateSkillInput): Promise<ISkill> {
  const normalizedName = input.name.trim().toLowerCase();
  const duplicate = await SkillModel.findOne({
    user: userId,
    normalizedName,
    type: input.type,
  }).lean();

  if (duplicate) {
    throw new AppError(
      409,
      `You already listed "${input.name.trim()}" under your ${input.type} skills.`,
      'DUPLICATE_SKILL',
    );
  }

  return SkillModel.create({
    user: userId,
    name: input.name.trim(),
    normalizedName,
    category: input.category.trim(),
    type: input.type,
    proficiency: input.proficiency,
    description: input.description?.trim() ?? '',
  });
}

export async function updateSkill(
  userId: string,
  skillId: string,
  updates: UpdateSkillInput,
): Promise<ISkill> {
  const skill = await SkillModel.findById(skillId);
  if (!skill) {
    throw new AppError(404, 'Skill not found.', 'NOT_FOUND');
  }

  if (skill.user.toString() !== userId) {
    throw new AppError(403, 'You are not authorized to modify this skill.', 'FORBIDDEN');
  }

  const nextName = updates.name !== undefined ? updates.name.trim() : skill.name;
  const nextNormalized = nextName.toLowerCase();
  const nextType = updates.type !== undefined ? updates.type : skill.type;

  const conflict = await SkillModel.findOne({
    _id: { $ne: skill._id },
    user: userId,
    normalizedName: nextNormalized,
    type: nextType,
  }).lean();

  if (conflict) {
    throw new AppError(
      409,
      `You already listed "${nextName}" under your ${nextType} skills.`,
      'DUPLICATE_SKILL',
    );
  }

  skill.name = nextName;
  skill.normalizedName = nextNormalized;
  skill.type = nextType;
  if (updates.category !== undefined) skill.category = updates.category.trim();
  if (updates.proficiency !== undefined) skill.proficiency = updates.proficiency;
  if (updates.description !== undefined) skill.description = updates.description.trim();

  await skill.save();
  return skill;
}

export async function deleteSkill(userId: string, skillId: string): Promise<void> {
  const skill = await SkillModel.findById(skillId);
  if (!skill) {
    throw new AppError(404, 'Skill not found.', 'NOT_FOUND');
  }

  if (skill.user.toString() !== userId) {
    throw new AppError(403, 'You are not authorized to delete this skill.', 'FORBIDDEN');
  }

  await skill.deleteOne();
}
