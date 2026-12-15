import { Router } from 'express';
import * as skillController from '../controllers/skill.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { validateBody, validateObjectIdParam } from '../middleware/validate.middleware';
import { createSkillSchema, updateSkillSchema } from '../utils/validators';

const router = Router();

router.use(requireAuth);

router.get('/', skillController.listMySkills);
router.post('/', validateBody(createSkillSchema), skillController.createSkill);
router.patch(
  '/:id',
  validateObjectIdParam('id'),
  validateBody(updateSkillSchema),
  skillController.updateSkill,
);
router.delete('/:id', validateObjectIdParam('id'), skillController.deleteSkill);

export default router;
