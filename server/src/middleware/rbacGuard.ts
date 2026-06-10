/**
 * RBAC middleware
 * ─────────────────────────────────────────────────────────────────────────────
 * rbacGuard           — allow only the listed roles  (AND logic across guards)
 * requireSelfOrAdmin  — allow if req.user.id === targetId OR is staff
 * requireStaff        — shorthand: SUPER_ADMIN | ADMIN | ACCOUNTANT
 * requireAdmin        — shorthand: SUPER_ADMIN | ADMIN
 * requireSuperAdmin   — shorthand: SUPER_ADMIN only
 */

import { RequestHandler } from 'express';
import { RoleName } from '@prisma/client';
import { AppError } from '../utils/AppError';

// ── Core guard ───────────────────────────────────────────────────────────────

/** Restricts a route to the specified roles. Must run after authGuard. */
export const rbacGuard =
  (...allowed: RoleName[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) return next(AppError.unauthorized());
    if (!allowed.includes(req.user.role)) return next(AppError.forbidden());
    next();
  };

// ── Convenience shorthands ───────────────────────────────────────────────────

export const requireSuperAdmin = rbacGuard(RoleName.SUPER_ADMIN);

export const requireAdmin = rbacGuard(RoleName.SUPER_ADMIN, RoleName.ADMIN);

export const requireStaff = rbacGuard(
  RoleName.SUPER_ADMIN,
  RoleName.ADMIN,
  RoleName.ACCOUNTANT,
);

// ── Ownership guard ──────────────────────────────────────────────────────────

/**
 * Allows the request if:
 *   a) the authenticated user's id matches `getTargetId(req)`, OR
 *   b) the authenticated user has one of the `adminRoles`.
 *
 * Usage:
 *   router.get('/:id/profile',
 *     authGuard,
 *     requireSelfOrAdmin(req => req.params.id),
 *     controller.getProfile,
 *   );
 */
export const requireSelfOrAdmin =
  (
    getTargetId: (req: Parameters<RequestHandler>[0]) => string,
    adminRoles: RoleName[] = [RoleName.SUPER_ADMIN, RoleName.ADMIN],
  ): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) return next(AppError.unauthorized());
    const targetId = getTargetId(req);
    const isSelf = req.user.id === targetId;
    const isAdmin = adminRoles.includes(req.user.role);
    if (!isSelf && !isAdmin) return next(AppError.forbidden());
    next();
  };
