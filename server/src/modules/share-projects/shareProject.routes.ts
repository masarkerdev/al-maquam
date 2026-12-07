/**
 * Share-project routes — SUPER_ADMIN / ADMIN only.
 * (Members see their own holdings via /dashboard/member.)
 */
import { Router } from 'express';
import { RoleName } from '@prisma/client';
import { shareProjectController } from './shareProject.controller';
import { authGuard } from '../../middleware/authGuard';
import { rbacGuard } from '../../middleware/rbacGuard';

const router = Router();

router.use(authGuard);
router.use(rbacGuard(RoleName.SUPER_ADMIN, RoleName.ADMIN));

router.get('/',    shareProjectController.list);
router.post('/',   shareProjectController.create);

// Holdings (literal 'holdings' path before /:id)
router.patch('/holdings/:holdingId',  shareProjectController.updateHolding);
router.delete('/holdings/:holdingId', shareProjectController.removeHolding);

router.get('/:id',           shareProjectController.get);
router.post('/:id/holdings', shareProjectController.addHolding);
router.post('/:id/settle',   shareProjectController.settle);
router.patch('/:id/value',   shareProjectController.updateValue);
router.patch('/:id',         shareProjectController.update);
router.delete('/:id',        shareProjectController.remove);

export default router;
