import { Router } from 'express';
import { RoleName } from '@prisma/client';
import { reportController } from './report.controller';
import { authGuard }        from '../../middleware/authGuard';
import { rbacGuard }        from '../../middleware/rbacGuard';
import { validate }         from '../../middleware/validate';
import {
  rangeSchema,
  periodSchema,
  memberWiseSchema,
  monthlyReportSchema,
  yearlyReportSchema,
  expenseReportSchema,
  dueReportSchema,
} from './report.schema';

const router = Router();
const STAFF  = [RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.ACCOUNTANT] as const;

router.use(authGuard, rbacGuard(...STAFF));

// ── Existing summary endpoints (keep for dashboard) ───────────────────────────
router.get('/financial-summary', validate(rangeSchema),  reportController.financialSummary);
router.get('/contributions',     validate(periodSchema), reportController.contributions);
router.get('/donations',         validate(rangeSchema),  reportController.donations);
router.get('/expenses',          validate(rangeSchema),  reportController.expenses);
router.get('/defaulters',                                reportController.defaulters);

// ── Detail + export endpoints (?format=json|excel) ────────────────────────────
router.get('/member-wise',   validate(memberWiseSchema),  reportController.memberWise);
router.get('/monthly',       validate(monthlyReportSchema), reportController.monthlyReport);
router.get('/yearly',        validate(yearlyReportSchema),  reportController.yearlyReport);
router.get('/expense-report',validate(expenseReportSchema), reportController.expenseReport);
router.get('/due-report',    validate(dueReportSchema),     reportController.dueReport);

export default router;
