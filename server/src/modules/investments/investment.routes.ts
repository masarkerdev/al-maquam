/**
 * Investment routes — SUPER_ADMIN / ADMIN only.
 * (Members see their own share via /dashboard/member, not here.)
 */
import { Router } from 'express';
import { RoleName } from '@prisma/client';
import { investmentController } from './investment.controller';
import { authGuard } from '../../middleware/authGuard';
import { rbacGuard } from '../../middleware/rbacGuard';

const router = Router();

router.use(authGuard);
router.use(rbacGuard(RoleName.SUPER_ADMIN, RoleName.ADMIN));

router.get('/',          investmentController.list);
router.get('/summary',   investmentController.summary);
router.get('/treasury',  investmentController.treasury);
router.get('/ownership', investmentController.ownership);

// Profit distribution (literal paths before /:id)
router.get('/distributions',        investmentController.listDistributions);
router.get('/distributions/:id',    investmentController.getDistribution);
router.post('/distributions',       investmentController.createDistribution);
router.delete('/distributions/:id', investmentController.deleteDistribution);

router.post('/',         investmentController.create);
router.patch('/:id/value', investmentController.updateValue);
router.patch('/:id',     investmentController.update);
router.delete('/:id',    investmentController.remove);

export default router;
