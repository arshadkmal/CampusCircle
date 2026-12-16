import { Router } from 'express';
import * as circleController from '../controllers/circle.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { validateBody, validateObjectIdParam } from '../middleware/validate.middleware';
import {
  addCircleNoteSchema,
  createCircleSchema,
  inviteToCircleSchema,
  respondInvitationSchema,
  updateCircleStatusSchema,
} from '../utils/validators';

const router = Router();

router.use(requireAuth);

router.get('/', circleController.listCircles);
router.post('/', validateBody(createCircleSchema), circleController.createCircle);
router.get('/:id', validateObjectIdParam('id'), circleController.getCircleDetails);
router.post(
  '/:id/invite',
  validateObjectIdParam('id'),
  validateBody(inviteToCircleSchema),
  circleController.inviteMember,
);
router.post(
  '/:id/invitations/respond',
  validateObjectIdParam('id'),
  validateBody(respondInvitationSchema),
  circleController.respondInvitation,
);
router.post('/:id/join', validateObjectIdParam('id'), circleController.joinCircle);
router.post('/:id/leave', validateObjectIdParam('id'), circleController.leaveCircle);
router.patch(
  '/:id/status',
  validateObjectIdParam('id'),
  validateBody(updateCircleStatusSchema),
  circleController.completeCircle,
);
router.post(
  '/:id/notes',
  validateObjectIdParam('id'),
  validateBody(addCircleNoteSchema),
  circleController.addNote,
);

export default router;
