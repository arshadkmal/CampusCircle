import cors from 'cors';
import express, { Express } from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';
import { sanitizeNoSqlMiddleware } from './middleware/validate.middleware';
import apiRouter from './routes';

export function createApiApp(): Express {
  const app = express();

  app.set('trust proxy', 1);

  // Security headers compatible with iframe preview and Vite dev assets
  app.use(
    helmet({
      contentSecurityPolicy: false,
      frameguard: false,
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // Explicit origin allowlist CORS (never wildcard '*' on authenticated endpoints)
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (env.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        // Allow same-host Cloud Run / preview origins dynamically when matching APP_URL host
        try {
          const parsed = new URL(origin);
          const allowedHosts = env.corsOrigins
            .map((o) => {
              try {
                return new URL(o).host;
              } catch {
                return '';
              }
            })
            .filter(Boolean);
          if (allowedHosts.includes(parsed.host)) {
            callback(null, true);
            return;
          }
        } catch {
          // fall through to reject
        }
        callback(null, false);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    }),
  );

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    skip: () => env.isTest,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests. Please slow down and try again shortly.',
      },
    },
  });

  app.use('/api', apiLimiter);
  app.use('/api', express.json({ limit: '100kb' }));
  app.use('/api', express.urlencoded({ extended: false, limit: '100kb' }));
  app.use('/api', sanitizeNoSqlMiddleware);

  app.use('/api', apiRouter);
  app.use('/api', notFoundHandler);
  app.use('/api', errorHandler);

  return app;
}
