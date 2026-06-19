import { Router } from 'express';
import { RoleName } from '@prisma/client';
import { dashboardController } from './dashboard.controller';
import { authGuard } from '../../middleware/authGuard';
import { rbacGuard } from '../../middleware/rbacGuard';

const router = Router();
const STAFF = [RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.ACCOUNTANT] as const;

router.use(authGuard);

router.get('/admin', rbacGuard(...STAFF), dashboardController.admin);
// Monthly matrix is visible to staff AND members (shared contribution ledger)
router.get('/monthly-matrix', rbacGuard(...STAFF, RoleName.MEMBER), dashboardController.monthlyMatrix);
router.get('/member', rbacGuard(RoleName.MEMBER), dashboardController.member);

export default router;
