import { Request, Response } from 'express';
import { clearSessionCookie, setSessionCookie } from '../middleware/auth.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import * as authService from '../services/auth.service';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.registerStudent(req.body);
  setSessionCookie(req, res, result.token);
  res.status(201).json({ success: true, data: result });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.loginStudent(req.body.email, req.body.password);
  setSessionCookie(req, res, result.token);
  res.status(200).json({ success: true, data: result });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  await authService.logoutStudent(req.user!.id);
  clearSessionCookie(req, res);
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
  const auth = await authService.changeStudentPassword(
    req.user!.id,
    req.body.currentPassword,
    req.body.newPassword,
  );
  setSessionCookie(req, res, auth.token);
  res.status(200).json({
    success: true,
    message: 'Password updated successfully. Previous sessions have been revoked.',
    data: auth,
  });
});
