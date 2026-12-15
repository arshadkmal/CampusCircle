import { Router } from 'express';
import * as progressController from '../controllers/progress.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { validateBody, validateObjectIdParam } from '../middleware/validate.middleware';
import { createTrackSchema, toggleMilestoneSchema } from '../utils/validators';

const router = Router();

router.use(requireAuth);

router.get('/', progressController.getProgressSummary);
router.post('/tracks', validateBody(createTrackSchema), progressController.createTrack);
router.patch(
  '/tracks/:id/milestones/:milestoneId',
  validateObjectIdParam('id'),
  validateObjectIdParam('milestoneId'),
  validateBody(toggleMilestoneSchema),
  progressController.toggleMilestone,
);
router.delete('/tracks/:id', validateObjectIdParam('id'), progressController.deleteTrack);

export default router;
