import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { ZodTypeAny } from 'zod';
import { AppError } from './error.middleware';

function containsProhibitedKeys(value: unknown, depth = 0): boolean {
  if (depth > 12 || value === null || value === undefined) return false;
  if (Array.isArray(value)) {
    return value.some((item) => containsProhibitedKeys(item, depth + 1));
  }
  if (typeof value === 'object') {
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (key.startsWith('$') || key.includes('.') || key === '__proto__' || key === 'constructor') {
        return true;
      }
      if (containsProhibitedKeys(nested, depth + 1)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Blocks MongoDB operator injection payloads ($ne, $gt, $where, dotted keys, prototype keys)
 * across body, query, and route parameters before controllers run.
 */
export function sanitizeNoSqlMiddleware(req: Request, _res: Response, next: NextFunction): void {
  if (
    containsProhibitedKeys(req.body) ||
    containsProhibitedKeys(req.query) ||
    containsProhibitedKeys(req.params)
  ) {
    next(
      new AppError(
        400,
        'Invalid request payload: prohibited operator keys detected.',
        'UNSAFE_INPUT',
      ),
    );
    return;
  }
  next();
}

export function validateBody(schema: ZodTypeAny) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      next(parsed.error);
      return;
    }
    req.body = parsed.data;
    next();
  };
}

export function validateQuery(schema: ZodTypeAny) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      next(parsed.error);
      return;
    }
    (req as Request & { validatedQuery?: unknown }).validatedQuery = parsed.data;
    next();
  };
}

export function validateObjectIdParam(paramName = 'id') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const rawValue = req.params[paramName];
    const value = Array.isArray(rawValue) ? rawValue[0] : rawValue;
    if (!value || !mongoose.Types.ObjectId.isValid(value)) {
      next(new AppError(400, `Invalid identifier in parameter "${paramName}".`, 'INVALID_ID'));
      return;
    }
    next();
  };
}
