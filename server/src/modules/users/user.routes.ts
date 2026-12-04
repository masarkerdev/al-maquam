import { Router } from 'express';
import { RoleName } from '@prisma/client';
import { userController } from './user.controller';
import { authGuard } from '../../middleware/authGuard';
import { rbacGuard } from '../../middleware/rbacGuard';
import { validate } from '../../middleware/validate';
import { createUserSchema, updateUserSchema, resetPasswordSchema, userIdSchema, listUsersSchema } from './user.schema';

const router = Router();

// All user-management routes are SUPER_ADMIN only
router.use(authGuard, rbacGuard(RoleName.SUPER_ADMIN));

router.get('/', validate(listUsersSchema), userController.list);
router.post('/', validate(createUserSchema), userController.create);
router.patch('/:id', validate(updateUserSchema), userController.update);

// SUPER_ADMIN resets a member's (or any account's) password
router.patch('/:id/password', validate(resetPasswordSchema), userController.resetPassword);

// Hard delete — permanently removes the account (with safety rails in the service)
router.delete('/:id', validate(userIdSchema), userController.remove);

export default router;
