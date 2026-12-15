import { Request, Response } from 'express';
import { asyncHandler } from '../middleware/error.middleware';
import { SessionStatus } from '../models/Session.model';
import * as sessionService from '../services/session.service';

export const listSessions = asyncHandler(async (req: Request, res: Response) => {
  const rawStatus = typeof req.query.status === 'string' ? req.query.status : undefined;
  const status: SessionStatus | undefined =
    rawStatus === 'scheduled' ||
    rawStatus === 'confirmed' ||
    rawStatus === 'completed' ||
    rawStatus === 'cancelled'
      ? rawStatus
      : undefined;

  const sessions = await sessionService.listUserSessions(req.user!.id, status);
  res.status(200).json({ success: true, data: { sessions } });
});

export const createSession = asyncHandler(async (req: Request, res: Response) => {
  const session = await sessionService.createLearningSession(req.user!.id, req.body);
  res.status(201).json({ success: true, data: { session } });
});

export const getSessionDetails = asyncHandler(async (req: Request, res: Response) => {
  const session = await sessionService.getSessionById(String(req.params.id), req.user!.id);
  res.status(200).json({ success: true, data: { session } });
});

export const updateStatus = asyncHandler(async (req: Request, res: Response) => {
  const session = await sessionService.updateSessionStatus(
    String(req.params.id),
    req.user!.id,
    req.body.status,
    req.body.completionSummary,
  );
  res.status(200).json({ success: true, data: { session } });
});

export const recordProgress = asyncHandler(async (req: Request, res: Response) => {
  const session = await sessionService.recordSessionProgress(
    String(req.params.id),
    req.user!.id,
    req.body.summary,
    req.body.skillsPracticed,
  );
  res.status(201).json({ success: true, data: { session } });
});
