/**
 * Auth middleware
 * ─────────────────────────────────────────────────────────────────────────────
 * authGuard      — rejects unauthenticated requests (required auth)
 * optionalAuth   — attaches req.user when a valid Bearer token is present
 *                  but never blocks the request (useful for public+private routes)
 */

import { RequestHandler } from 'express';
import { RoleName } from '@prisma/client';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { verifyAccessToken } from '../utils/jwt';

function extractAndVerify(authHeader: string | undefined): Express.AuthUser | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  try {
    const payload = verifyAccessToken(token);
    return {
      id: payload.sub,
      email: payload.email,
      role: payload.role as unknown as RoleName,
    };
  } catch {
    return null;
  }
}

/** Requires a valid Bearer access token. Attaches req.user. */
export const authGuard = asyncHandler(async (req, _res, next) => {
  const user = extractAndVerify(req.headers.authorization);
  if (!user) throw AppError.unauthorized('Missing or invalid access token');
  req.user = user;
  next();
});

/** Attaches req.user when a valid token is present; never blocks. */
export const optionalAuth: RequestHandler = (req, _res, next) => {
  req.user = extractAndVerify(req.headers.authorization) ?? undefined;
  next();
};
