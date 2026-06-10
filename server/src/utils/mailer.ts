/**
 * Mailer utility
 * ─────────────────────────────────────────────────────────────────────────────
 * In development (or when SMTP_HOST is absent) every outgoing email is
 * written to the console so you can work without an SMTP server.
 *
 * In production set the four SMTP_* env vars and wire in nodemailer:
 *
 *   npm install nodemailer && npm install -D @types/nodemailer
 *
 * Then uncomment the nodemailer section below.
 */

import { env, isProd } from '../config/env';

export interface MailOptions {
  to: string;
  subject: string;
  text: string;
  html: string;
}

// ─── Nodemailer transport (uncomment in production) ──────────────────────────
//
// import nodemailer from 'nodemailer';
//
// const transport = nodemailer.createTransport({
//   host: env.SMTP_HOST,
//   port: env.SMTP_PORT,
//   secure: env.SMTP_SECURE,
//   auth: env.SMTP_USER
//     ? { user: env.SMTP_USER, pass: env.SMTP_PASS }
//     : undefined,
// });
// ─────────────────────────────────────────────────────────────────────────────

export async function sendMail(opts: MailOptions): Promise<void> {
  const from = env.SMTP_FROM;

  if (!isProd || !env.SMTP_HOST) {
    // Development: print to console so you can copy-paste the reset link
    console.log('\n──────────────────────── 📧 DEV MAIL ────────────────────────');
    console.log(`From   : ${from}`);
    console.log(`To     : ${opts.to}`);
    console.log(`Subject: ${opts.subject}`);
    console.log('─────────────────────────────────────────────────────────────');
    console.log(opts.text);
    console.log('─────────────────────────────────────────────────────────────\n');
    return;
  }

  // Production — swap this block for the nodemailer call above once installed:
  // await transport.sendMail({ from, ...opts });
  console.warn('[mailer] SMTP not configured — email not sent to', opts.to);
}

// ── Template helpers ─────────────────────────────────────────────────────────

export function passwordResetMail(to: string, resetUrl: string): MailOptions {
  return {
    to,
    subject: 'Al Maqam Foundation — Password Reset',
    text: [
      'You requested a password reset for your Al Maqam Foundation account.',
      '',
      'Click the link below within 15 minutes to set a new password:',
      resetUrl,
      '',
      'If you did not request this, please ignore this email.',
      'Your password will not change.',
    ].join('\n'),
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:auto">
        <h2 style="color:#1d4ed8">Al Maqam Foundation</h2>
        <p>You requested a password reset.</p>
        <p>Click the button below within <strong>15 minutes</strong>:</p>
        <a href="${resetUrl}"
           style="display:inline-block;padding:12px 24px;background:#1d4ed8;color:#fff;
                  border-radius:6px;text-decoration:none;font-weight:600">
          Reset Password
        </a>
        <p style="margin-top:24px;color:#6b7280;font-size:13px">
          If you did not request this, ignore this email — your password will not change.<br>
          Link expires in 15 minutes.
        </p>
        <hr style="margin-top:32px;border:none;border-top:1px solid #e5e7eb">
        <p style="color:#9ca3af;font-size:12px">
          Al Maqam Foundation Management System
        </p>
      </div>
    `,
  };
}
