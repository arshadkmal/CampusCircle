import { Request, Response } from 'express';
import { asyncHandler } from '../middleware/error.middleware';
import { SkillType } from '../models/Skill.model';
import * as skillService from '../services/skill.service';

export const listMySkills = asyncHandler(async (req: Request, res: Response) => {
  const rawType = typeof req.query.type === 'string' ? req.query.type : undefined;
  const typeFilter: SkillType | undefined =
    rawType === 'teach' || rawType === 'learn' ? rawType : undefined;
  const skills = await skillService.listUserSkills(req.user!.id, typeFilter);
  res.status(200).json({ success: true, data: { skills } });
});

export const createSkill = asyncHandler(async (req: Request, res: Response) => {
  const skill = await skillService.createSkill(req.user!.id, req.body);
  res.status(201).json({ success: true, data: { skill } });
});

export const updateSkill = asyncHandler(async (req: Request, res: Response) => {
  const skill = await skillService.updateSkill(req.user!.id, String(req.params.id), req.body);
  res.status(200).json({ success: true, data: { skill } });
});

export const deleteSkill = asyncHandler(async (req: Request, res: Response) => {
  await skillService.deleteSkill(req.user!.id, String(req.params.id));
  res.status(200).json({ success: true, message: 'Skill deleted successfully.' });
});
