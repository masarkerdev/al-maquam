import { Router } from 'express';
import { RoleName } from '@prisma/client';
import { noticeController } from './notice.controller';
import { authGuard } from '../../middleware/authGuard';
import { rbacGuard } from '../../middleware/rbacGuard';
import { validate } from '../../middleware/validate';
import { createNoticeSchema, updateNoticeSchema, noticeIdSchema, listNoticesSchema } from './notice.schema';

const router = Router();
const EDITORS = [RoleName.SUPER_ADMIN, RoleName.ADMIN] as const;

router.use(authGuard);

router.get('/', validate(listNoticesSchema), noticeController.list); // all roles (filtered in service)
router.get('/:id', validate(noticeIdSchema), noticeController.getById);
router.post('/', rbacGuard(...EDITORS), validate(createNoticeSchema), noticeController.create);
router.patch('/:id', rbacGuard(...EDITORS), validate(updateNoticeSchema), noticeController.update);
router.delete('/:id', rbacGuard(...EDITORS), validate(noticeIdSchema), noticeController.remove);

export default router;
