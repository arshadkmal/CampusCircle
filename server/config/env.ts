import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

// Ephemeral CSPRNG fallback used ONLY in local development / automated test runs when JWT_SECRET is omitted.
// Production strictly requires a configured stable JWT_SECRET via assertProductionConfig().
const ephemeralDevJwtSecret = crypto.randomBytes(32).toString('hex');

const rawCorsOrigins = [
  process.env.CORS_ORIGIN,
  process.env.APP_URL,
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]
  .filter((value): value is string => Boolean(value && value.trim()))
  .flatMap((value) => value.split(',').map((origin) => origin.trim()))
  .filter((origin) => origin.length > 0 && origin !== 'MY_APP_URL');

function normalizeEnvValue(raw: string | undefined): string {
  const trimmed = (raw || '').trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test',
  port: Number(process.env.PORT || 3000),
  mongodbUri: normalizeEnvValue(process.env.MONGODB_URI),
  jwtSecret: normalizeEnvValue(process.env.JWT_SECRET) || ephemeralDevJwtSecret,
  hasConfiguredJwtSecret: Boolean(normalizeEnvValue(process.env.JWT_SECRET)),
  jwtExpiresIn: (process.env.JWT_EXPIRES_IN || '7d').trim(),
  corsOrigins: Array.from(new Set(rawCorsOrigins)),
  bcryptRounds: process.env.NODE_ENV === 'test' ? 6 : 12,
};

/**
 * Enforces mandatory security configuration in production so the server never boots
 * with an ephemeral signing key or weak JWT secret.
 */
export function assertProductionConfig(
  runtimeEnv: Pick<typeof env, 'isProduction' | 'hasConfiguredJwtSecret' | 'jwtSecret'> = env,
): void {
  if (!runtimeEnv.isProduction) return;

  if (!runtimeEnv.hasConfiguredJwtSecret) {
    throw new Error(
      'Fatal configuration error: JWT_SECRET environment variable is required in production.',
    );
  }
  if (runtimeEnv.jwtSecret.length < 32) {
    throw new Error(
      'Fatal configuration error: JWT_SECRET must be at least 32 characters long in production.',
    );
  }
}
