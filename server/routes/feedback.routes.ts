import { Router } from 'express';
import * as feedbackController from '../controllers/feedback.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { createFeedbackSchema } from '../utils/validators';

const router = Router();

router.use(requireAuth);

router.get('/', feedbackController.listFeedback);
router.post('/', validateBody(createFeedbackSchema), feedbackController.submitFeedback);

export default router;
