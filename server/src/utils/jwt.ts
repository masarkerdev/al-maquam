import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';

// ── Payload shapes ───────────────────────────────────────────────────────────

export interface TokenPayload {
  sub: string;   // user id
  email: string;
  role: string;  // RoleName
}

export interface ResetTokenPayload {
  sub: string;          // user id
  email: string;
  purpose: 'password-reset';
}

type Decoded<T> = T & { iat: number; exp: number };

// ── Access token (15 m) ──────────────────────────────────────────────────────
export const signAccessToken = (p: TokenPayload): string =>
  jwt.sign(p, env.JWT_ACCESS_SECRET, { expiresIn: env.JWT_ACCESS_EXPIRES } as SignOptions);

export const verifyAccessToken = (token: string): Decoded<TokenPayload> =>
  jwt.verify(token, env.JWT_ACCESS_SECRET) as Decoded<TokenPayload>;

// ── Refresh token (7 d) ──────────────────────────────────────────────────────
export const signRefreshToken = (p: TokenPayload): string =>
  jwt.sign(p, env.JWT_REFRESH_SECRET, { expiresIn: env.JWT_REFRESH_EXPIRES } as SignOptions);

export const verifyRefreshToken = (token: string): Decoded<TokenPayload> =>
  jwt.verify(token, env.JWT_REFRESH_SECRET) as Decoded<TokenPayload>;

// ── Password-reset token (15 m, separate secret) ────────────────────────────
export const signResetToken = (p: ResetTokenPayload): string =>
  jwt.sign(p, env.JWT_RESET_SECRET, { expiresIn: env.JWT_RESET_EXPIRES } as SignOptions);

export const verifyResetToken = (token: string): Decoded<ResetTokenPayload> => {
  const decoded = jwt.verify(token, env.JWT_RESET_SECRET) as Decoded<ResetTokenPayload>;
  // Extra guard: token must have been issued with the correct purpose claim
  if (decoded.purpose !== 'password-reset') {
    throw new Error('Token purpose mismatch');
  }
  return decoded;
};
