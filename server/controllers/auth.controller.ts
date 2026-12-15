import { Request, Response } from 'express';
import { asyncHandler } from '../middleware/error.middleware';
import * as authService from '../services/auth.service';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.registerStudent(req.body);
  res.status(201).json({ success: true, data: result });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.loginStudent(req.body.email, req.body.password);
  res.status(200).json({ success: true, data: result });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  await authService.logoutStudent(req.user!.id);
  res.status(200).json({
    success: true,
    message: 'Signed out successfully. Active session tokens have been revoked.',
  });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const student = await authService.getAuthenticatedStudent(req.user!.id);
  res.status(200).json({ success: true, data: { student } });
});

export const changePassword = asyncHandler(async (req: Request, res: Response) => {
  await authService.changeStudentPassword(
    req.user!.id,
    req.body.currentPassword,
    req.body.newPassword,
  );
  res.status(200).json({ success: true, message: 'Password updated successfully.' });
});
