/**
 * Expense routes
 * ─────────────────────────────────────────────────────────────────────────────
 * Workflow:  PENDING → APPROVED → PAID
 *                    ↘ REJECTED
 *
 * Fixed paths (/categories, /stats, /monthly-report, /yearly-report)
 * must come BEFORE /:id routes.
 *
 * RBAC
 * ┌────────────────────────────────────────────┬──────────────────────────────┐
 * │ Endpoint                                   │ Allowed roles                │
 * ├────────────────────────────────────────────┼──────────────────────────────┤
 * │ GET  /categories                           │ STAFF                        │
 * │ GET  /stats                                │ STAFF                        │
 * │ GET  /monthly-report                       │ STAFF                        │
 * │ GET  /yearly-report                        │ STAFF                        │
 * │ GET  /                                     │ STAFF                        │
 * │ POST /                                     │ STAFF (any staff can request)│
 * │ GET  /:id                                  │ STAFF                        │
 * │ PATCH /:id                                 │ STAFF (PENDING only)         │
 * │ DELETE /:id                                │ SUPER_ADMIN (not if PAID)    │
 * │ POST /:id/approve                          │ ACCOUNTANT, SUPER_ADMIN      │
 * │ POST /:id/reject                           │ ACCOUNTANT, SUPER_ADMIN      │
 * │ POST /:id/mark-paid                        │ ACCOUNTANT, SUPER_ADMIN      │
 * └────────────────────────────────────────────┴──────────────────────────────┘
 */

import { Router } from 'express';
import { RoleName } from '@prisma/client';
import { expenseController } from './expense.controller';
import { authGuard }         from '../../middleware/authGuard';
import { rbacGuard, requireStaff, requireSuperAdmin } from '../../middleware/rbacGuard';
import { validate }          from '../../middleware/validate';
import {
  createExpenseSchema,
  updateExpenseSchema,
  expenseIdSchema,
  rejectSchema,
  markPaidSchema,
  listExpensesSchema,
  monthlyReportSchema,
  yearlyReportSchema,
} from './expense.schema';

const router   = Router();
const APPROVERS = [RoleName.ACCOUNTANT, RoleName.SUPER_ADMIN] as const;

router.use(authGuard);

// ── Fixed paths (must precede /:id) ──────────────────────────────────────────

/**
 * GET /expenses/categories
 * Full category catalogue: key, label, description, color, icon.
 */
router.get('/categories', requireStaff, expenseController.categories);

/**
 * GET /expenses/stats
 * Snapshot: totals by status + category, this-month vs. last-month.
 */
router.get('/stats', requireStaff, expenseController.stats);

/**
 * GET /expenses/monthly-report?year=2025&month=6
 * Full per-category + per-status breakdown for one calendar month.
 */
router.get(
  '/monthly-report',
  requireStaff,
  validate(monthlyReportSchema),
  expenseController.monthlyReport,
);

/**
 * GET /expenses/yearly-report?year=2025&approvedOnly=true
 * Annual trend: month-by-month, category totals, top 10 expenses.
 */
router.get(
  '/yearly-report',
  requireStaff,
  validate(yearlyReportSchema),
  expenseController.yearlyReport,
);

// ── Collection ────────────────────────────────────────────────────────────────

/**
 * GET  /expenses  — paginated list; supports search, date range, amount range,
 *                   category/status filter, and 6-axis sorting
 * POST /expenses  — submit a new expense request (PENDING)
 */
router
  .route('/')
  .get( requireStaff, validate(listExpensesSchema), expenseController.list)
  .post(requireStaff, validate(createExpenseSchema), expenseController.create);

// ── Individual expense ────────────────────────────────────────────────────────

/**
 * GET    /expenses/:id  — full record with category metadata
 * PATCH  /expenses/:id  — edit (PENDING only; any staff can edit their own)
 * DELETE /expenses/:id  — hard-delete (SUPER_ADMIN; blocked if PAID)
 */
router
  .route('/:id')
  .get(   requireStaff,    validate(expenseIdSchema),    expenseController.getById)
  .patch( requireStaff,    validate(updateExpenseSchema), expenseController.update)
  .delete(requireSuperAdmin, validate(expenseIdSchema),  expenseController.remove);

/**
 * POST /expenses/:id/approve
 * Moves PENDING → APPROVED.
 * Separation of duties: requester ≠ approver (enforced in service).
 */
router.post(
  '/:id/approve',
  rbacGuard(...APPROVERS),
  validate(expenseIdSchema),
  expenseController.approve,
);

/**
 * POST /expenses/:id/reject
 * Moves PENDING → REJECTED with optional reason.
 */
router.post(
  '/:id/reject',
  rbacGuard(...APPROVERS),
  validate(rejectSchema),
  expenseController.reject,
);

/**
 * POST /expenses/:id/mark-paid
 * Final step: APPROVED → PAID after physical disbursement.
 * Body: { paidAt?: Date, note?: string }
 */
router.post(
  '/:id/mark-paid',
  rbacGuard(...APPROVERS),
  validate(markPaidSchema),
  expenseController.markPaid,
);


// DELETE /expenses/:id — only PENDING or REJECTED expenses can be deleted
router.delete('/:id', requireStaff, expenseController.deleteExpense);

export default router;
