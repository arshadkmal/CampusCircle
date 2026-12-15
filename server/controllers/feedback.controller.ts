import { Request, Response } from 'express';
import { asyncHandler } from '../middleware/error.middleware';
import * as feedbackService from '../services/feedback.service';

export const submitFeedback = asyncHandler(async (req: Request, res: Response) => {
  const feedback = await feedbackService.submitFeedback(req.user!.id, req.body);
  res.status(201).json({ success: true, data: { feedback } });
});

export const listFeedback = asyncHandler(async (req: Request, res: Response) => {
  const rawDir = typeof req.query.direction === 'string' ? req.query.direction : 'all';
  const direction =
    rawDir === 'received' || rawDir === 'given' ? rawDir : 'all';
  const data = await feedbackService.listUserFeedback(req.user!.id, direction);
  res.status(200).json({ success: true, data });
});
