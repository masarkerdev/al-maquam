/**
 * Contribution routes
 * ─────────────────────────────────────────────────────────────────────────────
 * Fixed-segment routes are declared BEFORE /:id to avoid mis-matching.
 *
 * RBAC
 * ┌──────────────────────────────────────────────┬──────────────────────────┐
 * │ Endpoint                                     │ Allowed roles            │
 * ├──────────────────────────────────────────────┼──────────────────────────┤
 * │ POST /generate                               │ STAFF                    │
 * │ POST /generate-special                       │ ACCOUNTANT, SUPER_ADMIN  │
 * │ GET  /special-collections                    │ STAFF                    │
 * │ GET  /monthly-report                         │ STAFF                    │
 * │ GET  /due-summary                            │ STAFF                    │
 * │ GET  /defaulters                             │ STAFF                    │
 * │ GET  /member/:memberId/due                   │ All (MEMBER = own)       │
 * │ GET  /                                       │ STAFF                    │
 * │ POST /                                       │ STAFF                    │
 * │ GET  /:id                                    │ All (MEMBER = own)       │
 * │ PATCH /:id                                   │ ACCOUNTANT, SUPER_ADMIN  │
 * │ DELETE /:id                                  │ SUPER_ADMIN              │
 * │ POST /:id/pay                                │ STAFF                    │
 * │ POST /:id/waive                              │ ACCOUNTANT, SUPER_ADMIN  │
 * └──────────────────────────────────────────────┴──────────────────────────┘
 */

import { Router } from 'express';
import { RoleName } from '@prisma/client';
import { contributionController }  from './contribution.controller';
import { authGuard }               from '../../middleware/authGuard';
import { rbacGuard, requireStaff, requireSuperAdmin } from '../../middleware/rbacGuard';
import { validate }                from '../../middleware/validate';
import {
  addContributionSchema,
  generateSchema,
  generateSpecialSchema,
  specialCollectionsSchema,
  listContributionsSchema,
  contributionIdSchema,
  paySchema,
  updateContributionSchema,
  waiveSchema,
  rejectPaymentSchema,
  monthlyReportSchema,
  dueSummarySchema,
  memberDueSchema,
  defaultersSchema,
} from './contribution.schema';

const router = Router();

const APPROVERS = [RoleName.ACCOUNTANT, RoleName.SUPER_ADMIN] as const;

router.use(authGuard);

// ── Fixed routes (must precede /:id) ─────────────────────────────────────────

/**
 * POST /contributions/generate
 * Bulk-create 5 000 BDT MONTHLY rows for all eligible active members.
 * Idempotent via the unique (member, year, month, title) DB constraint.
 */
router.post(
  '/generate',
  requireStaff,
  validate(generateSchema),
  contributionController.generate,
);

/**
 * POST /contributions/generate-special
 * Bulk-create a SPECIAL collection (per-head amount + title) for all active members.
 * ACCOUNTANT / SUPER_ADMIN only — a special collection charges every member.
 */
router.post(
  '/generate-special',
  rbacGuard(...APPROVERS),
  validate(generateSpecialSchema),
  contributionController.generateSpecial,
);

/**
 * GET /contributions/special-collections?year=&month=
 * All SPECIAL contributions grouped by collection, with progress totals.
 */
router.get(
  '/special-collections',
  requireStaff,
  validate(specialCollectionsSchema),
  contributionController.specialCollections,
);

/**
 * GET /contributions/monthly-report?year=&month=
 * Full status breakdown + per-member table for one calendar month.
 * Includes members with no record yet ("not generated").
 */
router.get(
  '/monthly-report',
  requireStaff,
  validate(monthlyReportSchema),
  contributionController.monthlyReport,
);

/**
 * GET /contributions/due-summary?upToYear=&upToMonth=&status=
 * Cumulative Expected vs. Paid for all active members.
 * Formula: Expected = monthsElapsed(joinDate, upToYear, upToMonth) × 5 000
 */
router.get(
  '/due-summary',
  requireStaff,
  validate(dueSummarySchema),
  contributionController.dueSummary,
);

/**
 * GET /contributions/defaulters?year=&month=
 * All PENDING / PARTIAL contributions with outstanding balances.
 */
router.get(
  '/defaulters',
  requireStaff,
  validate(defaultersSchema),
  contributionController.defaulters,
);

/**
 * GET /contributions/member/:memberId/due
 * Individual due breakdown: expected total, paid, outstanding, unpaid list.
 * MEMBER role: own profile only (assertAccess enforced in service).
 */
router.get(
  '/member/:memberId/due',
  validate(memberDueSchema),
  contributionController.memberDue,
);

// ── Collection ────────────────────────────────────────────────────────────────

/**
 * GET  /contributions — paginated list with filters
 * POST /contributions — add a single contribution for one member
 */
router
  .route('/')
  .get(requireStaff, validate(listContributionsSchema), contributionController.list)
  .post(requireStaff, validate(addContributionSchema),  contributionController.add);

// ── Individual contribution ───────────────────────────────────────────────────

/**
 * GET    /contributions/:id — fetch one (MEMBER: own only)
 * PATCH  /contributions/:id — admin edit; status is re-derived
 * DELETE /contributions/:id — hard-delete (SUPER_ADMIN, not if PAID)
 */
router
  .route('/:id')
  .get(    validate(contributionIdSchema), contributionController.getById)
  .patch(  rbacGuard(...APPROVERS), validate(updateContributionSchema), contributionController.update)
  .delete( requireSuperAdmin, validate(contributionIdSchema), contributionController.remove);

/**
 * POST /contributions/:id/pay
 * Record a (partial or full) payment.
 * Surplus above amountDue is capped and surfaced in the response.
 */
router.post(
  '/:id/pay',
  requireStaff,
  validate(paySchema),
  contributionController.pay,
);

/**
 * POST /contributions/:id/waive
 * Mark as WAIVED. Can only waive PENDING or PARTIAL contributions.
 * Creates a permanent audit trail — once waived, edit is blocked.
 */
router.post(
  '/:id/waive',
  rbacGuard(...APPROVERS),
  validate(waiveSchema),
  contributionController.waive,
);


/**
 * POST /contributions/:id/submit-payment
 * Member submits payment proof — sets status to PARTIAL and adds note.
 * Admin verifies and approves via the normal pay endpoint.
 */
router.post(
  '/:id/submit-payment',
  authGuard,
  contributionController.submitPayment,
);

/**
 * POST /contributions/:id/reject-payment
 * Reject a member-submitted payment claim (reverts it out of the review queue).
 * STAFF only — same level as verifying a payment.
 */
router.post(
  '/:id/reject-payment',
  requireStaff,
  validate(rejectPaymentSchema),
  contributionController.rejectPayment,
);

export default router;
