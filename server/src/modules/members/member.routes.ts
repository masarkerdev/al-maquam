/**
 * Member routes
 * ─────────────────────────────────────────────────────────────────────────────
 * Route ordering matters: fixed paths (/stats, /search, /next-no, /me/profile)
 * must come BEFORE the parameterised /:id routes, otherwise Express matches them
 * as IDs.
 *
 * RBAC summary
 * ┌───────────────────────────────────────────┬────────────────────────────┐
 * │ Endpoint                                  │ Allowed roles              │
 * ├───────────────────────────────────────────┼────────────────────────────┤
 * │ GET   /stats                              │ SUPER_ADMIN ADMIN ACCT     │
 * │ GET   /search                             │ SUPER_ADMIN ADMIN ACCT     │
 * │ GET   /next-no                            │ SUPER_ADMIN ADMIN          │
 * │ PATCH /me/profile                         │ Self (logged-in member)    │
 * │ GET   /                                   │ SUPER_ADMIN ADMIN ACCT     │
 * │ POST  /                                   │ SUPER_ADMIN ADMIN          │
 * │ GET   /:id                                │ All (MEMBER = own only)    │
 * │ GET   /:id/profile                        │ All (MEMBER = own only)    │
 * │ GET   /:id/stats                          │ All (MEMBER = own only)    │
 * │ GET   /:id/contributions                  │ All (MEMBER = own only)    │
 * │ PATCH /:id                                │ SUPER_ADMIN ADMIN          │
 * │ PATCH /:id/status                         │ SUPER_ADMIN ADMIN          │
 * │ DELETE /:id                               │ SUPER_ADMIN                │
 * │ POST /:id/restore                         │ SUPER_ADMIN                │
 * │ POST /:id/photo                           │ All (MEMBER = own only)    │
 * │ DELETE /:id/photo                         │ All (MEMBER = own only)    │
 * └───────────────────────────────────────────┴────────────────────────────┘
 */

import { Router } from 'express';
import { RoleName } from '@prisma/client';
import { memberController } from './member.controller';
import { authGuard } from '../../middleware/authGuard';
import { AppError } from '../../utils/AppError';
import { ok } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { prisma } from '../../config/prisma';
import { rbacGuard, requireAdmin, requireStaff, requireSuperAdmin } from '../../middleware/rbacGuard';
import { validate } from '../../middleware/validate';
import {
  createMemberSchema,
  updateMemberSchema,
  listMembersSchema,
  searchMembersSchema,
  memberIdSchema,
  changeStatusSchema,
  memberContributionsSchema,
} from './member.schema';

const router = Router();

// Every member route requires authentication
router.use(authGuard);

// ── Fixed paths (must precede /:id) ──────────────────────────────────────────

/** Foundation-wide member stats (total, by-status, account & photo coverage) */
router.get('/stats',   requireStaff, memberController.globalStats);

/** Slim autocomplete — returns id, membershipNo, fullName, phone, email, status, photoUrl */
router.get('/search',  requireStaff, validate(searchMembersSchema), memberController.search);

/** Next auto-generated membership number for a given prefix */
router.get('/next-no', requireAdmin,  memberController.nextMembershipNo);

/**
 * PATCH /members/me/profile  — self-service.
 * The logged-in member updates their OWN contact info (phone / email / address).
 * No admin role required; resolves the member from the authenticated user.
 */
router.patch(
  '/me/profile',
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;

    const profile = await prisma.memberProfile.findFirst({
      where:  { userId, deletedAt: null },
      select: { id: true },
    });
    if (!profile) throw AppError.notFound('No member profile linked to this account');

    const { phone, email, address } = (req.body ?? {}) as {
      phone?: string;
      email?: string;
      address?: string;
    };

    const updated = await prisma.memberProfile.update({
      where: { id: profile.id },
      data: {
        // Only touch fields that were actually sent (empty ones are omitted by the form).
        ...(phone   !== undefined ? { phone }   : {}),
        ...(email   !== undefined ? { email }   : {}),
        ...(address !== undefined ? { address } : {}),
      },
    });

    return ok(res, updated);
  }),
);

// ── Collection ────────────────────────────────────────────────────────────────

/**
 * GET  /members  — paginated list with full-text search and filters
 * POST /members  — create a new member (optionally creates a portal account)
 */
router
  .route('/')
  .get(requireStaff, validate(listMembersSchema), memberController.list)
  .post(requireAdmin, validate(createMemberSchema), memberController.create);

// ── Individual member ─────────────────────────────────────────────────────────

/**
 * GET   /members/:id  — card-level profile (MEMBER: own only)
 * PATCH /members/:id  — edit member fields (admin only)
 * DELETE /members/:id — soft-delete (super admin; blocked if unpaid dues)
 */
router
  .route('/:id')
  .get(validate(memberIdSchema), memberController.getById)
  .patch(requireAdmin, validate(updateMemberSchema), memberController.update)
  .delete(requireSuperAdmin, validate(memberIdSchema), memberController.deleteMember);

/**
 * GET /members/:id/profile
 * Full profile: linked user, last 24 contributions, relation counts.
 * MEMBER role: own only (assertAccess in service).
 */
router.get(
  '/:id/profile',
  validate(memberIdSchema),
  memberController.getProfile,
);

/**
 * GET /members/:id/stats
 * Lifetime contribution + donation statistics.
 */
router.get(
  '/:id/stats',
  validate(memberIdSchema),
  memberController.getStats,
);

/**
 * GET /members/:id/contributions?page=&limit=&year=
 * Paginated contribution history (MEMBER: own only).
 */
router.get(
  '/:id/contributions',
  validate(memberContributionsSchema),
  memberController.getContributions,
);

/**
 * PATCH /members/:id/status  — change status (ACTIVE / INACTIVE / SUSPENDED)
 */
router.patch(
  '/:id/status',
  requireAdmin,
  validate(changeStatusSchema),
  memberController.changeStatus,
);

/**
 * POST /members/:id/restore  — un-delete a soft-deleted member (SUPER_ADMIN)
 */
router.post(
  '/:id/restore',
  requireSuperAdmin,
  validate(memberIdSchema),
  memberController.restore,
);

// ── Photo routes ──────────────────────────────────────────────────────────────
// Member photo upload/delete (POST / DELETE  /:id/photo) is registered in
// photo.routes.ts (Cloudinary + multer). A MEMBER may edit their own photo.

/**
 * POST /members/:id/approve — Super Admin approves a pending registration
 * Sets member status → ACTIVE and user isActive → true
 */
router.post(
  '/:id/approve',
  requireSuperAdmin,
  validate(memberIdSchema),
  memberController.approve,
);


export default router;
