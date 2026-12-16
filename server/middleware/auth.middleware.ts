import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { ProfileModel } from '../models/Profile.model';
import { UserModel } from '../models/User.model';
import { AppError } from './error.middleware';

export const SESSION_COOKIE_NAME = 'cc_session';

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

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

function isHttpsRequest(req: Request): boolean {
  const forwardedProto = req.headers['x-forwarded-proto'];
  if (typeof forwardedProto === 'string' && forwardedProto.split(',')[0].trim() === 'https') {
    return true;
  }
  return Boolean(req.secure);
}

/**
 * Sets an HttpOnly session cookie so SPA sessions survive browser refresh without
 * storing JWTs in localStorage or sessionStorage.
 */
export function setSessionCookie(req: Request, res: Response, token: string): void {
  const secure = isHttpsRequest(req) || env.isProduction;
  const maxAgeSeconds = 7 * 24 * 60 * 60;
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (secure) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(req: Request, res: Response): void {
  const secure = isHttpsRequest(req) || env.isProduction;
  const parts = [`${SESSION_COOKIE_NAME}=`, 'Path=/', 'HttpOnly', 'Max-Age=0'];
  if (secure) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function hasValidCsrfGuard(req: Request): boolean {
  const requestedWith = req.headers['x-requested-with'];
  if (typeof requestedWith === 'string' && requestedWith.trim().length > 0) {
    return true;
  }
  const origin = req.headers.origin;
  const expectedHost = (
    (typeof req.headers['x-forwarded-host'] === 'string'
      ? req.headers['x-forwarded-host'].split(',')[0].trim()
      : '') ||
    req.headers.host ||
    ''
  ).toLowerCase();

  if (typeof origin === 'string' && expectedHost) {
    try {
      return new URL(origin).host.toLowerCase() === expectedHost;
    } catch {
      return false;
    }
  }
  return false;
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    let token = '';
    let usedCookieAuth = false;

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else {
      const cookies = parseCookies(req.headers.cookie);
      if (cookies[SESSION_COOKIE_NAME]) {
        token = cookies[SESSION_COOKIE_NAME];
        usedCookieAuth = true;
      }
    }

    if (!token) {
      throw new AppError(401, 'Authentication required. Please sign in to continue.', 'UNAUTHORIZED');
    }

    // Enforce CSRF check on mutating routes authenticated solely via cookie
    const isMutating = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase());
    if (usedCookieAuth && isMutating && !hasValidCsrfGuard(req)) {
      throw new AppError(403, 'Missing CSRF verification header or matching origin.', 'CSRF_FAILED');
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
      throw new AppError(
        401,
        'Student account associated with this token no longer exists.',
        'UNAUTHORIZED',
      );
    }

    if (user.tokenVersion !== decoded.tv) {
      throw new AppError(
        401,
        'Session has been signed out or expired. Please log in again.',
        'TOKEN_REVOKED',
      );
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
