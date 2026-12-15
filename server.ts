import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { createApiApp } from './server/app';
import { connectDatabase, registerGracefulShutdown } from './server/config/database';
import { env } from './server/config/env';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer(): Promise<void> {
  registerGracefulShutdown();
  // Attempt MongoDB Atlas connection via Mongoose on startup (non-fatal if MONGODB_URI is not set yet)
  await connectDatabase();

  const app = createApiApp();

  if (env.isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  } else {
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
