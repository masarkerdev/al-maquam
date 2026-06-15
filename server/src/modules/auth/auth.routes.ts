/**
 * Auth routes
 * ─────────────────────────────────────────────────────────────────────────────
 * Public (no token required):
 *   POST /auth/login
 *   POST /auth/refresh
 *   POST /auth/forgot-password
 *   POST /auth/reset-password
 *
 * Protected (valid Bearer access token required):
 *   POST /auth/logout
 *   GET  /auth/me
 *   POST /auth/change-password
 *
 * Rate limiters are applied globally in app.ts (login) and per-route here
 * (forgot-password — prevents email flooding).
 */

import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authController } from './auth.controller';
import { authGuard } from '../../middleware/authGuard';
import { validate } from '../../middleware/validate';
import {
  loginSchema,
  refreshSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  registerSchema,
} from './auth.schema';

const router = Router();

// ── Rate limiters ─────────────────────────────────────────────────────────────

/** Strict limit on forgot-password to prevent email flooding (5 / 15 min). */
const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many password-reset requests. Please try again in 15 minutes.',
    },
  },
});

/** Loose limit on reset-password (10 / 15 min — token already time-limits this). */
const resetPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: 'RATE_LIMITED', message: 'Too many attempts. Please try again later.' },
  },
});

// ── Public routes ─────────────────────────────────────────────────────────────

// Login: additional rate limiting is applied in app.ts (20 req / 15 min per IP)
router.post('/login', validate(loginSchema), authController.login);

// Refresh: accepts token from cookie or body; no auth middleware needed
router.post('/refresh', validate(refreshSchema), authController.refresh);

// Forgot password: strict rate-limited to prevent email flooding
router.post(
  '/forgot-password',
  forgotPasswordLimiter,
  validate(forgotPasswordSchema),
  authController.forgotPassword,
);

// Reset password: token-gated (JWT validates identity); rate-limited
router.post(
  '/reset-password',
  resetPasswordLimiter,
  validate(resetPasswordSchema),
  authController.resetPassword,
);

// Public self-registration
router.post('/register', validate(registerSchema), authController.register);

// ── Protected routes (require valid access token) ─────────────────────────────

router.post('/logout', authGuard, authController.logout);
router.get('/me', authGuard, authController.me);
router.post('/change-password', authGuard, validate(changePasswordSchema), authController.changePassword);

export default router;
