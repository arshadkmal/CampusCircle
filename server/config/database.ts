import mongoose from 'mongoose';
import { env } from './env';

let lastConnectionError: string | null = null;
let listenersRegistered = false;

mongoose.set('strictQuery', true);
// Note: NoSQL operator injection is blocked at the HTTP boundary by sanitizeNoSqlMiddleware + Zod schemas;
// global mongoose sanitizeFilter is intentionally disabled so internal service queries ($ne, $in, $elemMatch) execute properly.

/**
 * Validates that MONGODB_URI uses a supported MongoDB Atlas SRV or standard MongoDB scheme.
 */
export function isValidMongoUri(uri: string): boolean {
  return /^mongodb(\+srv)?:\/\/.+/.test(uri.trim());
}

/**
 * Masks credentials in a MongoDB connection URI before any logging so secrets never leak.
 */
export function maskMongoUri(uri: string): string {
  return uri.replace(/(mongodb(?:\+srv)?:\/\/)([^@/]+)@/, '$1<redacted>@');
}

export function sanitizeErrorMessage(message: string): string {
  return maskMongoUri(message)
    .replace(/(password|passwd|pwd|secret|token)\s*[:=]\s*[^\s,;]+/gi, '$1=<redacted>')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer <redacted>');
}

function hasExplicitDatabaseName(uri: string): boolean {
  try {
    const withoutScheme = uri.replace(/^mongodb(?:\+srv)?:\/\//, '');
    const slashIdx = withoutScheme.indexOf('/');
    if (slashIdx === -1) return false;
    const afterSlash = withoutScheme.slice(slashIdx + 1).split('?')[0].trim();
    return afterSlash.length > 0;
  } catch {
    return false;
  }
}

let lastConnectionErrorCode: string | null = null;

export interface SafeUriDiagnostics {
  scheme: 'mongodb+srv' | 'mongodb' | 'other';
  hasCredentialsSection: boolean;
  hasMultipleAtSigns: boolean;
  hasAngleBracketsInCredentials: boolean;
  hasWhitespaceInCredentials: boolean;
  hasUnencodedReservedCharsInPassword: boolean;
  hasExplicitDatabaseName: boolean;
  authSourceParam: string | null;
  authMechanismParam: string | null;
  errorCode: string | null;
}

function inspectMongoUriDiagnostics(uri: string, errorCode: string | null): SafeUriDiagnostics {
  const scheme = uri.startsWith('mongodb+srv://')
    ? 'mongodb+srv'
    : uri.startsWith('mongodb://')
      ? 'mongodb'
      : 'other';

  const withoutScheme = uri.replace(/^mongodb(?:\+srv)?:\/\//, '');
  const slashIdx = withoutScheme.indexOf('/');
  const authority = slashIdx === -1 ? withoutScheme : withoutScheme.slice(0, slashIdx);
  const queryPart = uri.includes('?') ? uri.slice(uri.indexOf('?') + 1) : '';
  const params = new URLSearchParams(queryPart);

  const atMatches = authority.match(/@/g) ?? [];
  const hasCredentialsSection = atMatches.length > 0;
  const hasMultipleAtSigns = atMatches.length > 1;

  let hasAngleBracketsInCredentials = false;
  let hasWhitespaceInCredentials = false;
  let hasUnencodedReservedCharsInPassword = false;

  if (hasCredentialsSection) {
    const lastAt = authority.lastIndexOf('@');
    const userInfo = authority.slice(0, lastAt);
    hasAngleBracketsInCredentials = userInfo.includes('<') || userInfo.includes('>');
    hasWhitespaceInCredentials = /\s/.test(userInfo);

    const colonIdx = userInfo.indexOf(':');
    if (colonIdx !== -1) {
      const rawPassword = userInfo.slice(colonIdx + 1);
      // Detect unencoded reserved URI chars in password (excluding valid %XX sequences)
      const withoutValidPct = rawPassword.replace(/%[0-9a-fA-F]{2}/g, '');
      hasUnencodedReservedCharsInPassword = /[@:/?#[\]%!$&'()*+,;=]/.test(withoutValidPct);
    }
  }

  return {
    scheme,
    hasCredentialsSection,
    hasMultipleAtSigns,
    hasAngleBracketsInCredentials,
    hasWhitespaceInCredentials,
    hasUnencodedReservedCharsInPassword,
    hasExplicitDatabaseName: hasExplicitDatabaseName(uri),
    authSourceParam: params.get('authSource'),
    authMechanismParam: params.get('authMechanism'),
    errorCode,
  };
}

function registerConnectionListeners(): void {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    lastConnectionError = null;
    lastConnectionErrorCode = null;
    console.log(
      `[CampusCircle Atlas] Mongoose connected to MongoDB Atlas (db: ${mongoose.connection.name}).`,
    );
  });

  mongoose.connection.on('reconnected', () => {
    lastConnectionError = null;
    lastConnectionErrorCode = null;
    console.log('[CampusCircle Atlas] Mongoose reconnected to MongoDB.');
  });

  mongoose.connection.on('disconnected', () => {
    if (!lastConnectionError) {
      lastConnectionError = 'MongoDB connection was disconnected.';
    }
    console.warn('[CampusCircle Atlas] Mongoose disconnected from MongoDB.');
  });

  mongoose.connection.on('error', (error: Error & { code?: number | string; codeName?: string }) => {
    lastConnectionError = sanitizeErrorMessage(error.message);
    lastConnectionErrorCode = error.codeName
      ? `${error.codeName}${error.code ? ` (${error.code})` : ''}`
      : error.code
        ? String(error.code)
        : null;
    console.error(`[CampusCircle Atlas] Connection error: ${lastConnectionError}`);
  });
}

function stripPlaceholderBracketsFromUri(uri: string): string | null {
  const match = /^(mongodb(?:\+srv)?:\/\/)([^/@]+)@(.+)$/.exec(uri);
  if (!match) return null;
  const [, prefix, userInfo, rest] = match;
  const colonIdx = userInfo.indexOf(':');
  if (colonIdx === -1) return null;

  let username = userInfo.slice(0, colonIdx);
  let password = userInfo.slice(colonIdx + 1);
  let changed = false;

  if (username.startsWith('<') && username.endsWith('>') && username.length > 2) {
    username = username.slice(1, -1);
    changed = true;
  }
  if (password.startsWith('<') && password.endsWith('>') && password.length > 2) {
    password = password.slice(1, -1);
    changed = true;
  }

  if (!changed) return null;
  return `${prefix}${username}:${password}@${rest}`;
}

export async function connectDatabase(): Promise<boolean> {
  if (mongoose.connection.readyState === 1) {
    lastConnectionError = null;
    lastConnectionErrorCode = null;
    return true;
  }

  if (!env.mongodbUri) {
    lastConnectionError = 'MONGODB_URI is not configured in environment variables.';
    lastConnectionErrorCode = 'NOT_CONFIGURED';
    console.warn(`[CampusCircle Atlas] ${lastConnectionError}`);
    return false;
  }

  if (!isValidMongoUri(env.mongodbUri)) {
    lastConnectionError =
      'Invalid MONGODB_URI format. Expected a mongodb+srv:// (Atlas) or mongodb:// connection string.';
    lastConnectionErrorCode = 'INVALID_URI_FORMAT';
    console.error(`[CampusCircle Atlas] ${lastConnectionError}`);
    return false;
  }

  registerConnectionListeners();

  const buildConnectOptions = (uri: string) => ({
    appName: 'CampusCircle',
    ...(hasExplicitDatabaseName(uri) ? {} : { dbName: 'campuscircle' }),
    autoIndex: !env.isProduction,
    maxPoolSize: 10,
    minPoolSize: 1,
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
    socketTimeoutMS: 45000,
    retryWrites: true,
    w: 'majority' as const,
  });

  try {
    await mongoose.connect(env.mongodbUri, buildConnectOptions(env.mongodbUri));
    lastConnectionError = null;
    lastConnectionErrorCode = null;
    console.log(
      `[CampusCircle Atlas] Connected cleanly to ${maskMongoUri(env.mongodbUri)} (db: ${mongoose.connection.name})`,
    );
    return true;
  } catch (error) {
    const errObj = error as Error & { code?: number | string; codeName?: string };
    const rawMsg =
      errObj instanceof Error ? errObj.message : 'Failed to connect to MongoDB Atlas.';

    // If initial auth failed and credentials were wrapped in Atlas placeholder `<...>` brackets, retry once cleanly
    const strippedUri =
      /bad auth|authentication failed/i.test(rawMsg)
        ? stripPlaceholderBracketsFromUri(env.mongodbUri)
        : null;

    if (strippedUri) {
      try {
        await mongoose.disconnect().catch(() => undefined);
        await mongoose.connect(strippedUri, buildConnectOptions(strippedUri));
        lastConnectionError = null;
        lastConnectionErrorCode = null;
        console.warn(
          '[CampusCircle Atlas] Connected after stripping accidental surrounding < > placeholder brackets from MONGODB_URI credentials. Please remove < > from your MONGODB_URI secret.',
        );
        return true;
      } catch (retryError) {
        const retryObj = retryError as Error & { code?: number | string; codeName?: string };
        lastConnectionError = sanitizeErrorMessage(
          retryObj instanceof Error ? retryObj.message : rawMsg,
        );
        lastConnectionErrorCode = retryObj?.codeName
          ? `${retryObj.codeName}${retryObj.code ? ` (${retryObj.code})` : ''}`
          : retryObj?.code
            ? String(retryObj.code)
            : null;
        console.error(`[CampusCircle Atlas] Connection failed after bracket cleanup: ${lastConnectionError}`);
        return false;
      }
    }

    lastConnectionError = sanitizeErrorMessage(rawMsg);
    lastConnectionErrorCode = errObj?.codeName
      ? `${errObj.codeName}${errObj.code ? ` (${errObj.code})` : ''}`
      : errObj?.code
        ? String(errObj.code)
        : null;
    console.error(`[CampusCircle Atlas] Initial connection failed: ${lastConnectionError}`);
    return false;
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function registerGracefulShutdown(): void {
  const shutdown = async (signal: string) => {
    console.log(`[CampusCircle Atlas] Received ${signal}. Closing MongoDB connection...`);
    await disconnectDatabase();
    process.exit(0);
  };
  process.once('SIGINT', () => void shutdown('SIGINT'));
  process.once('SIGTERM', () => void shutdown('SIGTERM'));
}

export function isDatabaseConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

export function getDatabaseStatus(): {
  connected: boolean;
  state: string;
  configured: boolean;
  provider: 'MongoDB Atlas (Mongoose)';
  databaseName: string | null;
  error: string | null;
  diagnostics: SafeUriDiagnostics | null;
} {
  const states: Record<number, string> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  const connected = mongoose.connection.readyState === 1;
  return {
    connected,
    state: states[mongoose.connection.readyState] ?? 'unknown',
    configured: Boolean(env.mongodbUri),
    provider: 'MongoDB Atlas (Mongoose)',
    databaseName: connected ? mongoose.connection.name || null : null,
    error: connected ? null : lastConnectionError,
    diagnostics:
      !connected && env.mongodbUri
        ? inspectMongoUriDiagnostics(env.mongodbUri, lastConnectionErrorCode)
        : null,
  };
}
