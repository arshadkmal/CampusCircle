import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

// Ephemeral CSPRNG fallback used only when JWT_SECRET is not provided in the environment.
// In production, always set JWT_SECRET via environment variables / Secrets manager.
const ephemeralJwtSecret = crypto.randomBytes(32).toString('hex');

const rawCorsOrigins = [
  process.env.CORS_ORIGIN,
  process.env.APP_URL,
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]
  .filter((value): value is string => Boolean(value && value.trim()))
  .flatMap((value) => value.split(',').map((origin) => origin.trim()))
  .filter((origin) => origin.length > 0 && origin !== 'MY_APP_URL');

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT || 3000),
  mongodbUri: (process.env.MONGODB_URI || '').trim(),
  jwtSecret: (process.env.JWT_SECRET || '').trim() || ephemeralJwtSecret,
  hasConfiguredJwtSecret: Boolean((process.env.JWT_SECRET || '').trim()),
  jwtExpiresIn: (process.env.JWT_EXPIRES_IN || '7d').trim(),
  corsOrigins: Array.from(new Set(rawCorsOrigins)),
  bcryptRounds: 12,
};
