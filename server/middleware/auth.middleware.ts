import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { ProfileModel } from '../models/Profile.model';
import { UserModel } from '../models/User.model';
import { AppError } from './error.middleware';

export interface AuthTokenPayload {
  sub: string;
  tv: number;
  iat?: number;
  exp?: number;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  college: string;
  course: string;
  tokenVersion: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      validatedQuery?: unknown;
    }
  }
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError(401, 'Authentication required. Provide a valid Bearer token.', 'UNAUTHORIZED');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError(401, 'Authentication token is missing.', 'UNAUTHORIZED');
    }

    let decoded: AuthTokenPayload;
    try {
      decoded = jwt.verify(token, env.jwtSecret, {
        algorithms: ['HS256'],
      }) as AuthTokenPayload;
    } catch {
      throw new AppError(401, 'Invalid or expired authentication token.', 'INVALID_TOKEN');
    }

    if (!decoded.sub || typeof decoded.tv !== 'number') {
      throw new AppError(401, 'Malformed authentication token.', 'INVALID_TOKEN');
    }

    const [user, profile] = await Promise.all([
      UserModel.findById(decoded.sub).select('email tokenVersion'),
      ProfileModel.findOne({ user: decoded.sub }).select('name college course'),
    ]);

    if (!user) {
      throw new AppError(401, 'Student account associated with this token no longer exists.', 'UNAUTHORIZED');
    }

    if (user.tokenVersion !== decoded.tv) {
      throw new AppError(401, 'Session has been signed out or expired. Please log in again.', 'TOKEN_REVOKED');
    }

    req.user = {
      id: user._id.toString(),
      email: user.email,
      name: profile?.name ?? '',
      college: profile?.college ?? 'Microtek College',
      course: profile?.course ?? 'BCA',
      tokenVersion: user.tokenVersion,
    };

    next();
  } catch (error) {
    next(error);
  }
}
