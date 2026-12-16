import { NextFunction, Request, Response } from 'express';
import { getDatabaseStatus, isDatabaseConnected } from '../config/database';
import { AppError } from './error.middleware';

export function requireDatabase(_req: Request, _res: Response, next: NextFunction): void {
  if (!isDatabaseConnected()) {
    const status = getDatabaseStatus();
    next(
      new AppError(
        503,
        status.configured
          ? `MongoDB Atlas connection failed${status.error ? `: ${status.error}` : '. Please verify your MONGODB_URI credentials and Atlas Network Access.'}`
          : 'MongoDB is not configured. Set MONGODB_URI in your server environment to connect Mongoose.',
        'DATABASE_UNAVAILABLE',
      ),
    );
    return;
  }
  next();
}
