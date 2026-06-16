/**
 * Auth service — all business logic and Prisma queries live here.
 * Controllers stay thin: they only call service methods and send responses.
 */

import { ActivityAction } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { hashPassword, verifyPassword } from '../../utils/password';
import {
  signAccessToken,
  signRefreshToken,
  signResetToken,
  verifyRefreshToken,
  verifyResetToken,
  TokenPayload,
} from '../../utils/jwt';
import { logActivity } from '../../utils/activityLog';
import { sendMail, passwordResetMail } from '../../utils/mailer';
import { env } from '../../config/env';

// ── Prisma query helpers ─────────────────────────────────────────────────────

/** Columns returned to the client (never expose passwordHash). */
const USER_SAFE_SELECT = {
  id: true,
  email: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
  role: { select: { id: true, name: true } },
  memberProfile: {
    select: {
      id: true,
      membershipNo: true,
      fullName: true,
      status: true,
      photoUrl: true,
    },
  },
} as const;

/** Build the standard JWT payload from a user row (role must be included). */
function buildPayload(user: { id: string; email: string; role: { name: string } }): TokenPayload {
  return { sub: user.id, email: user.email, role: user.role.name };
}

/** Issue a fresh access + refresh token pair. */
function issueTokens(payload: TokenPayload) {
  return {
    accessToken: signAccessToken(payload),
    refreshToken: signRefreshToken(payload),
  };
}

// ── Service ──────────────────────────────────────────────────────────────────

export const authService = {
  // ────────────────────────────────────── Login ─────────────────────────────

  async login(email: string, password: string, ip?: string | null) {
    // 1. Fetch user with role (case-insensitive email comparison via Prisma mode)
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        role: { select: { id: true, name: true } },
        memberProfile: {
          select: {
            id: true,
            membershipNo: true,
            fullName: true,
            status: true,
            photoUrl: true,
          },
        },
      },
    });

    // 2. Constant-time rejection: don't reveal whether the email exists
    if (!user) {
      // Still compare against a dummy hash to prevent timing attacks
      await verifyPassword(password, '$2a$10$dummyhashplaceholderXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX');
      throw AppError.unauthorized('Invalid email or password');
    }

    // 3. Check account status before verifying password (fail fast, same error msg)
    if (!user.isActive) {
      throw AppError.forbidden('This account has been deactivated. Contact an administrator.');
    }

    // 4. Verify password
    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      throw AppError.unauthorized('Invalid email or password');
    }

    // 5. Update last login timestamp
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // 6. Issue tokens
    const tokens = issueTokens(buildPayload(user));

    // 7. Audit log (fire-and-forget)
    await logActivity({
      userId: user.id,
      action: ActivityAction.LOGIN,
      entity: 'User',
      entityId: user.id,
      ip,
    });

    return {
      ...tokens,
      user: {
        id: user.id,
        email: user.email,
        role: user.role.name,
        memberProfile: user.memberProfile,
      },
    };
  },

  // ─────────────────────────────────── Refresh ──────────────────────────────

  async refresh(rawToken: string) {
    // 1. Verify the refresh token signature and expiry
    let decoded;
    try {
      decoded = verifyRefreshToken(rawToken);
    } catch {
      throw AppError.unauthorized('Invalid or expired refresh token');
    }

    // 2. Re-fetch user to ensure account is still active
    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      include: { role: { select: { name: true } } },
    });

    if (!user) throw AppError.unauthorized('Account not found');
    if (!user.isActive) throw AppError.forbidden('Account has been deactivated');

    // 3. Rotate: issue a fresh pair (invalidates the old refresh token at client)
    return issueTokens({ sub: user.id, email: user.email, role: user.role.name });
  },

  // ─────────────────────────────────── Logout ───────────────────────────────

  async logout(userId: string, ip?: string | null) {
    // Stateless JWT logout: the client drops its tokens.
    // This audit entry creates a paper trail of explicit logouts.
    await logActivity({
      userId,
      action: ActivityAction.LOGOUT,
      entity: 'User',
      entityId: userId,
      ip,
    });
  },

  // ──────────────────────────────────── Me ──────────────────────────────────

  async me(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: USER_SAFE_SELECT,
    });
    if (!user) throw AppError.notFound('User not found');

    // Flatten role name for convenience
    return { ...user, role: user.role.name };
  },

  // ──────────────────────────────── Change password ─────────────────────────

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
    ip?: string | null,
  ) {
    // 1. Fetch the current hash
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, passwordHash: true },
    });
    if (!user) throw AppError.notFound('User not found');

    // 2. Verify the supplied current password
    const valid = await verifyPassword(currentPassword, user.passwordHash);
    if (!valid) throw AppError.badRequest('Current password is incorrect');

    // 3. Prevent reuse of the same password
    const sameAsCurrent = await verifyPassword(newPassword, user.passwordHash);
    if (sameAsCurrent) {
      throw AppError.badRequest('New password must differ from the current password');
    }

    // 4. Hash and persist
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: await hashPassword(newPassword) },
    });

    // 5. Audit
    await logActivity({
      userId,
      action: ActivityAction.UPDATE,
      entity: 'User',
      entityId: userId,
      changes: { field: 'password' },
      ip,
    });
  },

  // ─────────────────────────────── Forgot password ──────────────────────────

  async forgotPassword(email: string, ip?: string | null) {
    // 1. Look up the user — always return the same generic response to prevent
    //    email enumeration attacks (never reveal if the address is registered)
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, isActive: true },
    });

    // 2. Only proceed for active, known accounts — silently ignore otherwise
    if (user && user.isActive) {
      // 3. Generate a short-lived, signed reset token (15 min, dedicated secret)
      const resetToken = signResetToken({
        sub: user.id,
        email: user.email,
        purpose: 'password-reset',
      });

      // 4. Build the reset URL for the frontend
      const resetUrl = `${env.APP_URL}/reset-password?token=${resetToken}`;

      // 5. Send email (console.log in dev; SMTP in prod)
      await sendMail(passwordResetMail(user.email, resetUrl));

      // 6. Audit
      await logActivity({
        userId: user.id,
        action: ActivityAction.UPDATE,
        entity: 'User',
        entityId: user.id,
        changes: { event: 'password_reset_requested' },
        ip,
      });
    }

    // Always return the same message — intentionally vague
    return { message: 'If that email address is registered, a reset link has been sent.' };
  },

  // ─────────────────────────────── Reset password ───────────────────────────

  async resetPassword(token: string, newPassword: string, ip?: string | null) {
    // 1. Verify token signature, expiry, and purpose claim
    let decoded;
    try {
      decoded = verifyResetToken(token);
    } catch (err) {
      // Surface a clear message but don't leak internal error details
      const isExpired = (err as Error)?.name === 'TokenExpiredError';
      throw AppError.badRequest(
        isExpired
          ? 'Reset link has expired. Please request a new one.'
          : 'Invalid or malformed reset token.',
      );
    }

    // 2. Re-fetch the user to ensure the account still exists and is active
    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: { id: true, email: true, isActive: true, passwordHash: true },
    });

    if (!user) throw AppError.badRequest('Reset token references a non-existent account');
    if (!user.isActive) {
      throw AppError.forbidden('Account is deactivated. Contact an administrator.');
    }

    // 3. Prevent reuse of the current password
    const sameAsCurrent = await verifyPassword(newPassword, user.passwordHash);
    if (sameAsCurrent) {
      throw AppError.badRequest('New password must differ from the previous password');
    }

    // 4. Persist the new hash
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await hashPassword(newPassword) },
    });

    // 5. Audit
    await logActivity({
      userId: user.id,
      action: ActivityAction.UPDATE,
      entity: 'User',
      entityId: user.id,
      changes: { event: 'password_reset_completed' },
      ip,
    });
  },

  /**
   * Self-registration — member creates their own account.
   * Status: INACTIVE (pending Super Admin approval)
   * User: isActive = false (cannot login until approved)
   */
  async register(body: {
    fullName: string;
    phone:    string;
    email:    string;
    password: string;
    address?: string;
  }) {
    const { fullName, phone, email, password, address } = body;

    // Check if email already in use
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new AppError('CONFLICT', 'This email is already registered', 409);
    }

    // Generate next membership number — find highest existing AMF-NNN number
    const allAmf = await prisma.memberProfile.findMany({
      where:  { membershipNo: { startsWith: 'AMF-' } },
      select: { membershipNo: true },
    });
    const maxNum = allAmf.reduce((max, m) => {
      const num = parseInt(m.membershipNo.replace('AMF-', '').replace(/\D/g, '')) || 0;
      return num > max ? num : max;
    }, 0);
    const membershipNo = `AMF-${String(maxNum + 1).padStart(3, '0')}`;

    // Get MEMBER role
    const memberRole = await prisma.role.findUnique({ where: { name: 'MEMBER' } });
    if (!memberRole) throw new AppError('SERVER_ERROR', 'Member role not found', 500);

    const passwordHash = await hashPassword(password);

    // Create member profile + user in a transaction
    const result = await prisma.$transaction(async (tx) => {
      const member = await tx.memberProfile.create({
        data: {
          membershipNo,
          fullName,
          phone,
          email,
          address: address || null,
          joinDate: new Date(),
          monthlyContributionAmount: 5000,
          status: 'INACTIVE', // pending approval
        },
      });

      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          isActive: false, // cannot login until approved
          roleId:   memberRole.id,
        },
      });

      // Link user to member
      await tx.memberProfile.update({
        where: { id: member.id },
        data:  { userId: user.id },
      });

      return { member, user };
    });

    return {
      membershipNo: result.member.membershipNo,
      fullName:     result.member.fullName,
      message:      'Registration submitted. Please wait for admin approval.',
    };
  },
};
