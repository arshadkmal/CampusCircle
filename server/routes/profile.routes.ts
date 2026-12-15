import { Router } from 'express';
import * as profileController from '../controllers/profile.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { validateBody, validateObjectIdParam } from '../middleware/validate.middleware';
import { updateProfileSchema } from '../utils/validators';

const router = Router();

router.use(requireAuth);

router.get('/me', profileController.getMyProfile);
router.patch('/me', validateBody(updateProfileSchema), profileController.updateMyProfile);
router.get('/:id', validateObjectIdParam('id'), profileController.getStudentProfile);

export default router;
