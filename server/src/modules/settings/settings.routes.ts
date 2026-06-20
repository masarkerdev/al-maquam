/**
 * Settings routes
 * ─────────────────────────────────────────────────────────────────────────────
 *   GET /settings   — any authenticated user (needed for generate default + receipt)
 *   PUT /settings   — SUPER_ADMIN / ADMIN only
 */
import { Router } from 'express';
import { RoleName } from '@prisma/client';
import { settingsController } from './settings.controller';
import { authGuard } from '../../middleware/authGuard';
import { rbacGuard } from '../../middleware/rbacGuard';

const router = Router();

router.use(authGuard);

router.get('/', settingsController.get);
router.put('/', rbacGuard(RoleName.SUPER_ADMIN, RoleName.ADMIN), settingsController.update);

export default router;
