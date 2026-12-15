import { Router } from 'express';
import * as matchingController from '../controllers/matching.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { validateQuery } from '../middleware/validate.middleware';
import { matchingQuerySchema } from '../utils/validators';

const router = Router();

router.use(requireAuth);

router.get('/', validateQuery(matchingQuerySchema), matchingController.getRecommendations);

export default router;
