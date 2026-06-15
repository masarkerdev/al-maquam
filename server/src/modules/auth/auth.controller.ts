/**
 * Auth controllers — thin layer between HTTP and the auth service.
 * All business logic lives in auth.service.ts.
 */

import { isProd } from '../../config/env';
import { asyncHandler } from '../../utils/asyncHandler';
import { ok, created } from '../../utils/apiResponse';
import { AppError } from '../../utils/AppError';
import { authService } from './auth.service';

// ── Cookie config ─────────────────────────────────────────────────────────────

const REFRESH_COOKIE = 'refreshToken';

const refreshCookieOptions = {
  httpOnly: true,           // never readable by JS
  secure: isProd,           // HTTPS only in production
  sameSite: 'lax' as const, // CSRF protection
  path: '/api/v1/auth',     // limit cookie scope to auth routes
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
};

// ── Helper to read refresh token from cookie OR body ─────────────────────────
function extractRefreshToken(req: Parameters<typeof asyncHandler>[0] extends (...args: infer A) => unknown ? A[0] : never): string {
  return (req.cookies?.[REFRESH_COOKIE] as string | undefined) || (req.body?.refreshToken as string | undefined) || '';
}

// ── Controllers ───────────────────────────────────────────────────────────────

export const authController = {

  /**
   * POST /auth/login
   * Public. Returns access token in body; sets refresh token as httpOnly cookie.
   */
  login: asyncHandler(async (req, res) => {
    const ip = req.ip;
    const { email, password } = req.body as { email: string; password: string };
    const result = await authService.login(email, password, ip);

    res.cookie(REFRESH_COOKIE, result.refreshToken, refreshCookieOptions);

    return ok(res, {
      accessToken: result.accessToken,
      // Also include refreshToken in body so native/mobile clients can store it
      refreshToken: result.refreshToken,
      user: result.user,
    }, 'Login successful');
  }),

  /**
   * POST /auth/refresh
   * Public. Accepts refresh token from cookie or request body.
   * Returns a new access + refresh pair (rotation).
   */
  refresh: asyncHandler(async (req, res) => {
    const token = extractRefreshToken(req);
    if (!token) throw AppError.unauthorized('No refresh token provided');

    const tokens = await authService.refresh(token);
    res.cookie(REFRESH_COOKIE, tokens.refreshToken, refreshCookieOptions);

    return ok(res, tokens, 'Token refreshed');
  }),

  /**
   * POST /auth/logout
   * Protected. Clears the refresh cookie; client should also drop its access token.
   */
  logout: asyncHandler(async (req, res) => {
    await authService.logout(req.user!.id, req.ip);
    res.clearCookie(REFRESH_COOKIE, { path: '/api/v1/auth' });
    return ok(res, null, 'Logged out');
  }),

  /**
   * GET /auth/me
   * Protected. Returns the authenticated user's profile.
   */
  me: asyncHandler(async (req, res) => {
    const user = await authService.me(req.user!.id);
    return ok(res, user);
  }),

  /**
   * POST /auth/change-password
   * Protected. Requires the current password to update.
   */
  changePassword: asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body as {
      currentPassword: string;
      newPassword: string;
    };
    await authService.changePassword(req.user!.id, currentPassword, newPassword, req.ip);
    // Clear the refresh cookie so all existing sessions are invalidated
    res.clearCookie(REFRESH_COOKIE, { path: '/api/v1/auth' });
    return ok(res, null, 'Password changed. Please log in again.');
  }),

  /**
   * POST /auth/forgot-password
   * Public. Always returns 200 to prevent email enumeration.
   */
  forgotPassword: asyncHandler(async (req, res) => {
    const { email } = req.body as { email: string };
    const result = await authService.forgotPassword(email, req.ip);
    return ok(res, null, result.message);
  }),

  /**
   * POST /auth/reset-password
   * Public. Validates the reset token and sets the new password.
   */
  resetPassword: asyncHandler(async (req, res) => {
    const { token, newPassword } = req.body as { token: string; newPassword: string };
    await authService.resetPassword(token, newPassword, req.ip);
    return ok(res, null, 'Password reset successful. Please log in with your new password.');
  }),

  register: asyncHandler(async (req, res) => {
    const data = await authService.register(req.body);
    res.status(201).json({
      success: true,
      message: data.message,
      data: {
        membershipNo: data.membershipNo,
        fullName:     data.fullName,
      },
    });
  }),
};
