import { Request, Response } from 'express';
import { asyncHandler } from '../middleware/error.middleware';
import { CircleStatus } from '../models/SkillCircle.model';
import * as circleService from '../services/circle.service';

export const listCircles = asyncHandler(async (req: Request, res: Response) => {
  const rawStatus =
    typeof req.query.circleStatus === 'string'
      ? req.query.circleStatus
      : typeof req.query.status === 'string'
        ? req.query.status
        : undefined;
  const circleStatus: CircleStatus | undefined =
    rawStatus === 'forming' || rawStatus === 'active' || rawStatus === 'completed'
      ? rawStatus
      : undefined;
  const mineOnly = req.query.mine === 'true';

  const circles = await circleService.listSkillCircles(req.user!.id, { circleStatus, mineOnly });
  res.status(200).json({ success: true, data: { circles } });
});

export const createCircle = asyncHandler(async (req: Request, res: Response) => {
  const circle = await circleService.createSkillCircle(
    req.user!.id,
    req.user!.college,
    req.body,
  );
  res.status(201).json({ success: true, data: { circle } });
});

export const getCircleDetails = asyncHandler(async (req: Request, res: Response) => {
  const circle = await circleService.getSkillCircleDetails(String(req.params.id), req.user!.id);
  res.status(200).json({ success: true, data: { circle } });
});

export const inviteMember = asyncHandler(async (req: Request, res: Response) => {
  const circle = await circleService.inviteStudentToCircle(
    String(req.params.id),
    req.user!.id,
    req.body.userId,
  );
  res.status(200).json({ success: true, data: { circle } });
});

export const respondInvitation = asyncHandler(async (req: Request, res: Response) => {
  const result = await circleService.respondToCircleInvitation(
    String(req.params.id),
    req.user!.id,
    req.body.decision,
  );
  res.status(200).json({ success: true, data: result });
});

export const joinCircle = asyncHandler(async (req: Request, res: Response) => {
  const circle = await circleService.joinPublicSkillCircle(String(req.params.id), req.user!.id);
  res.status(200).json({ success: true, data: { circle } });
});

export const leaveCircle = asyncHandler(async (req: Request, res: Response) => {
  const result = await circleService.leaveSkillCircle(String(req.params.id), req.user!.id);
  res.status(200).json({ success: true, data: result });
});

export const completeCircle = asyncHandler(async (req: Request, res: Response) => {
  const circle = await circleService.completeSkillCircle(String(req.params.id), req.user!.id);
  res.status(200).json({ success: true, data: { circle } });
});

export const addNote = asyncHandler(async (req: Request, res: Response) => {
  const circle = await circleService.addCircleNote(
    String(req.params.id),
    req.user!.id,
    req.body.content,
  );
  res.status(201).json({ success: true, data: { circle } });
});
