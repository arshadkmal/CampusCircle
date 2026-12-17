import { Router } from 'express';
import { getDatabaseStatus } from '../config/database';
import { env } from '../config/env';
import { requireDatabase } from '../middleware/database.middleware';
import authRoutes from './auth.routes';
import circleRoutes from './circle.routes';
import connectionRoutes from './connection.routes';
import discoveryRoutes from './discovery.routes';
import feedbackRoutes from './feedback.routes';
import matchingRoutes from './matching.routes';
import profileRoutes from './profile.routes';
import progressRoutes from './progress.routes';
import sessionRoutes from './session.routes';
import skillRoutes from './skill.routes';

const router = Router();

router.get('/health', (_req, res) => {
  const db = getDatabaseStatus();
  res.status(200).json({
    success: true,
    service: 'CampusCircle REST API',
    college: 'Microtek College',
    database: {
      provider: db.provider,
      connected: db.connected,
      state: db.state,
      configured: db.configured,
      databaseName: db.databaseName,
      ...(!env.isProduction && db.error ? { error: db.error } : {}),
      ...(!env.isProduction && db.diagnostics ? { diagnostics: db.diagnostics } : {}),
      collections: [
        'Users',
        'Profiles',
        'Skills',
        'Connections',
        'SkillCircles',
        'Sessions',
        'Feedback',
      ],
    },
    modules: [
      'auth',
      'profiles',
      'skills',
      'students',
      'matches',
      'connections',
      'circles',
      'sessions',
      'progress',
      'feedback',
    ],
  });
});

// All 10 data modules require a live MongoDB connection via Mongoose (no mock DB)
router.use('/auth', requireDatabase, authRoutes);
router.use('/profiles', requireDatabase, profileRoutes);
router.use('/skills', requireDatabase, skillRoutes);
router.use('/students', requireDatabase, discoveryRoutes);
router.use('/matches', requireDatabase, matchingRoutes);
router.use('/connections', requireDatabase, connectionRoutes);
router.use('/circles', requireDatabase, circleRoutes);
router.use('/sessions', requireDatabase, sessionRoutes);
router.use('/progress', requireDatabase, progressRoutes);
router.use('/feedback', requireDatabase, feedbackRoutes);

export default router;
