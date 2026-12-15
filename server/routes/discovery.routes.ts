import { Router } from 'express';
import * as discoveryController from '../controllers/discovery.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { validateQuery } from '../middleware/validate.middleware';
import { discoverStudentsQuerySchema } from '../utils/validators';

const router = Router();

router.use(requireAuth);

router.get('/', validateQuery(discoverStudentsQuerySchema), discoveryController.discoverStudents);

export default router;
