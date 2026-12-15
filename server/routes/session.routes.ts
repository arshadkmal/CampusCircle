import { Router } from 'express';
import * as sessionController from '../controllers/session.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { validateBody, validateObjectIdParam } from '../middleware/validate.middleware';
import {
  createSessionSchema,
  recordSessionProgressSchema,
  updateSessionStatusSchema,
} from '../utils/validators';

const router = Router();

router.use(requireAuth);

router.get('/', sessionController.listSessions);
router.post('/', validateBody(createSessionSchema), sessionController.createSession);
router.get('/:id', validateObjectIdParam('id'), sessionController.getSessionDetails);
router.patch(
  '/:id/status',
  validateObjectIdParam('id'),
  validateBody(updateSessionStatusSchema),
  sessionController.updateStatus,
);
router.post(
  '/:id/progress',
  validateObjectIdParam('id'),
  validateBody(recordSessionProgressSchema),
  sessionController.recordProgress,
);

export default router;
