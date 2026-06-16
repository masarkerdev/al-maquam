import { Router } from 'express';
import { RoleName } from '@prisma/client';
import { donationController } from './donation.controller';
import { authGuard } from '../../middleware/authGuard';
import { rbacGuard, requireStaff } from '../../middleware/rbacGuard';
import { validate } from '../../middleware/validate';
import {
  createDonationSchema,
  updateDonationSchema,
  donationIdSchema,
  listDonationsSchema,
} from './donation.schema';

const router = Router();
const STAFF = [RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.ACCOUNTANT] as const;
const EDITORS = [RoleName.ACCOUNTANT, RoleName.SUPER_ADMIN] as const;

router.use(authGuard);

router.get('/', rbacGuard(...STAFF), validate(listDonationsSchema), donationController.list);
router.get('/:id', rbacGuard(...STAFF), validate(donationIdSchema), donationController.getById);
router.post('/', rbacGuard(...STAFF), validate(createDonationSchema), donationController.create);
router.patch('/:id', rbacGuard(...EDITORS), validate(updateDonationSchema), donationController.update);
router.delete('/:id', rbacGuard(RoleName.SUPER_ADMIN), validate(donationIdSchema), donationController.remove);


// DELETE /donations/:id
router.delete('/:id', requireStaff, donationController.deleteDonation);

export default router;
