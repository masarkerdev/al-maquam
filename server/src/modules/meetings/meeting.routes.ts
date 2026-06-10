import { Router } from 'express';
import { RoleName } from '@prisma/client';
import { meetingController } from './meeting.controller';
import { authGuard } from '../../middleware/authGuard';
import { rbacGuard } from '../../middleware/rbacGuard';
import { validate } from '../../middleware/validate';
import { createMeetingSchema, updateMeetingSchema, meetingIdSchema, listMeetingsSchema } from './meeting.schema';

const router = Router();
const ORGANIZERS = [RoleName.SUPER_ADMIN, RoleName.ADMIN] as const;

router.use(authGuard);

router.get('/', validate(listMeetingsSchema), meetingController.list); // all roles see schedule
router.get('/:id', validate(meetingIdSchema), meetingController.getById);
router.post('/', rbacGuard(...ORGANIZERS), validate(createMeetingSchema), meetingController.create);
router.patch('/:id', rbacGuard(...ORGANIZERS), validate(updateMeetingSchema), meetingController.update);
router.delete('/:id', rbacGuard(...ORGANIZERS), validate(meetingIdSchema), meetingController.remove);

export default router;
