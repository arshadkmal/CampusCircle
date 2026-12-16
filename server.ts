import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createApiApp } from './server/app';
import { connectDatabase, registerGracefulShutdown } from './server/config/database';
import { assertProductionConfig, env } from './server/config/env';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveDistDir(): string {
  // Works both when running `tsx server.ts` (root dir) and `node dist/server.mjs` (inside dist/)
  if (fs.existsSync(path.resolve(__dirname, 'index.html'))) {
    return __dirname;
  }
  return path.resolve(__dirname, 'dist');
}

async function startServer(): Promise<void> {
  assertProductionConfig();
  registerGracefulShutdown();

  // Attempt MongoDB Atlas connection via Mongoose on startup (non-fatal if MONGODB_URI is not set yet)
  await connectDatabase();

  const app = createApiApp();

  if (env.isProduction) {
    const distDir = resolveDistDir();
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    } else {
      console.warn(`[CampusCircle] Production build directory not found at ${distDir}.`);
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(env.port, '0.0.0.0', () => {
    console.log(
      `[CampusCircle] Server listening on http://0.0.0.0:${env.port} (${env.nodeEnv})`,
    );
  });
}

startServer().catch((error) => {
  console.error('[CampusCircle] Fatal startup error:', error);
  process.exit(1);
});
