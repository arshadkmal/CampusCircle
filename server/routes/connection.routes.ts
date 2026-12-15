import { Router } from 'express';
import * as connectionController from '../controllers/connection.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { validateBody, validateObjectIdParam } from '../middleware/validate.middleware';
import { createConnectionSchema, updateConnectionStatusSchema } from '../utils/validators';

const router = Router();

router.use(requireAuth);

router.get('/', connectionController.listConnections);
router.post('/', validateBody(createConnectionSchema), connectionController.sendRequest);
router.patch(
  '/:id/status',
  validateObjectIdParam('id'),
  validateBody(updateConnectionStatusSchema),
  connectionController.respondToRequest,
);
router.delete('/:id', validateObjectIdParam('id'), connectionController.removeConnection);

export default router;
