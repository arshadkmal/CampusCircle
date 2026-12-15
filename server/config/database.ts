import mongoose from 'mongoose';
import { env } from './env';

let lastConnectionError: string | null = null;
let listenersRegistered = false;

mongoose.set('strictQuery', true);
mongoose.set('sanitizeFilter', true);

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

function registerConnectionListeners(): void {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    lastConnectionError = null;
    console.log('[CampusCircle Atlas] Mongoose connected to MongoDB Atlas.');
  });

  mongoose.connection.on('reconnected', () => {
    lastConnectionError = null;
    console.log('[CampusCircle Atlas] Mongoose reconnected to MongoDB.');
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[CampusCircle Atlas] Mongoose disconnected from MongoDB.');
  });

  mongoose.connection.on('error', (error: Error) => {
    lastConnectionError = error.message;
    console.error(`[CampusCircle Atlas] Connection error: ${error.message}`);
  });
}

export async function connectDatabase(): Promise<boolean> {
  if (!env.mongodbUri) {
    lastConnectionError = 'MONGODB_URI is not configured in environment variables.';
    console.warn(`[CampusCircle Atlas] ${lastConnectionError}`);
    return false;
  }

  if (!isValidMongoUri(env.mongodbUri)) {
    lastConnectionError =
      'Invalid MONGODB_URI format. Expected a mongodb+srv:// (Atlas) or mongodb:// connection string.';
    console.error(`[CampusCircle Atlas] ${lastConnectionError}`);
    return false;
  }

  registerConnectionListeners();

  try {
    await mongoose.connect(env.mongodbUri, {
      appName: 'CampusCircle',
      autoIndex: !env.isProduction,
      maxPoolSize: 10,
      minPoolSize: 2,
      serverSelectionTimeoutMS: 8000,
      socketTimeoutMS: 45000,
      retryWrites: true,
      w: 'majority',
    });
    lastConnectionError = null;
    console.log(`[CampusCircle Atlas] Connected cleanly to ${maskMongoUri(env.mongodbUri)}`);
    return true;
  } catch (error) {
    lastConnectionError =
      error instanceof Error ? error.message : 'Failed to connect to MongoDB Atlas.';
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
  error: string | null;
} {
  const states: Record<number, string> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return {
    connected: mongoose.connection.readyState === 1,
    state: states[mongoose.connection.readyState] ?? 'unknown',
    configured: Boolean(env.mongodbUri),
    provider: 'MongoDB Atlas (Mongoose)',
    error: mongoose.connection.readyState === 1 ? null : lastConnectionError,
  };
}
