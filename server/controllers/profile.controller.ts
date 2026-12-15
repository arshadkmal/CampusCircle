import { Request, Response } from 'express';
import { asyncHandler } from '../middleware/error.middleware';
import * as profileService from '../services/profile.service';

export const getMyProfile = asyncHandler(async (req: Request, res: Response) => {
  const data = await profileService.getOwnProfile(req.user!.id);
  res.status(200).json({ success: true, data });
});

export const updateMyProfile = asyncHandler(async (req: Request, res: Response) => {
  const data = await profileService.updateOwnProfile(req.user!.id, req.body);
  res.status(200).json({ success: true, data });
});

export const getStudentProfile = asyncHandler(async (req: Request, res: Response) => {
  const targetId = String(req.params.id);
  const data = await profileService.getPublicStudentProfile(targetId, req.user!.id);
  res.status(200).json({ success: true, data });
});
