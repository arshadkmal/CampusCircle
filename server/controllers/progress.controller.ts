import { Request, Response } from 'express';
import { asyncHandler } from '../middleware/error.middleware';
import * as progressService from '../services/progress.service';

export const getProgressSummary = asyncHandler(async (req: Request, res: Response) => {
  const data = await progressService.getStudentProgressSummary(req.user!.id);
  res.status(200).json({ success: true, data });
});

export const createTrack = asyncHandler(async (req: Request, res: Response) => {
  const track = await progressService.createProgressTrack(req.user!.id, req.body);
  res.status(201).json({ success: true, data: { track } });
});

export const toggleMilestone = asyncHandler(async (req: Request, res: Response) => {
  const track = await progressService.toggleTrackMilestone(
    req.user!.id,
    String(req.params.id),
    String(req.params.milestoneId),
    req.body.done,
  );
  res.status(200).json({ success: true, data: { track } });
});

export const deleteTrack = asyncHandler(async (req: Request, res: Response) => {
  await progressService.deleteProgressTrack(req.user!.id, String(req.params.id));
  res.status(200).json({ success: true, message: 'Progress track deleted.' });
});
