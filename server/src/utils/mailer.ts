/**
 * Mailer utility — Al Maqam Foundation
 * Uses Gmail via nodemailer with App Password authentication.
 */

import nodemailer from 'nodemailer';
import { env, isProd } from '../config/env';

export interface MailOptions {
  to:      string | string[];
  subject: string;
  text:    string;
  html:    string;
}

// ── Transport ─────────────────────────────────────────────────────────────────

const transport = nodemailer.createTransport({
  host:   env.SMTP_HOST ?? 'smtp.gmail.com',
  port:   env.SMTP_PORT ?? 587,
  secure: env.SMTP_SECURE ?? false,
  auth:   env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  tls: {
    rejectUnauthorized: false,
  },
});

// ── Send ──────────────────────────────────────────────────────────────────────

export async function sendMail(opts: MailOptions): Promise<void> {
  const from = env.SMTP_FROM ?? 'Al Maqam Foundation <noreply@almaqam.org>';

  if (!env.SMTP_HOST || !env.SMTP_USER) {
    console.warn('[mailer] SMTP not configured — email not sent to', Array.isArray(opts.to) ? opts.to[0] : opts.to);
    return;
  }

  try {
    await transport.sendMail({ from, ...opts });
    console.log('[mailer] Email sent to', Array.isArray(opts.to) ? opts.to[0] : opts.to);
  } catch (err) {
    console.error('[mailer] Failed to send email:', err);
  }
}

// ── HTML wrapper ──────────────────────────────────────────────────────────────

function htmlWrap(body: string): string {
  return `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;background:#fff">
      <!-- Header -->
      <div style="background:#1e293b;padding:20px 24px;border-radius:8px 8px 0 0">
        <h2 style="color:#d97706;margin:0;font-size:18px">আল মাকাম ফাউন্ডেশন</h2>
        <p style="color:#94a3b8;margin:4px 0 0;font-size:12px">Al Maqam Foundation</p>
      </div>
      <!-- Body -->
      <div style="padding:24px;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 8px 8px">
        ${body}
        <hr style="margin:24px 0;border:none;border-top:1px solid #e2e8f0">
        <p style="color:#9ca3af;font-size:12px;margin:0">
          আল মাকাম ফাউন্ডেশন ম্যানেজমেন্ট সিস্টেম<br>
          Olua, Brahmanpara, Cumilla
        </p>
      </div>
    </div>
  `;
}

// ── Email templates ───────────────────────────────────────────────────────────

/** Monthly contribution reminder */
export function contributionReminderMail(opts: {
  to:           string;
  memberName:   string;
  month:        string;
  amount:       number;
  loginUrl:     string;
}): MailOptions {
  const amountStr = `৳${opts.amount.toLocaleString()}`;
  return {
    to:      opts.to,
    subject: `আল মাকাম ফাউন্ডেশন — ${opts.month} মাসের চাঁদার অনুস্মারক`,
    text: [
      `প্রিয় ${opts.memberName},`,
      '',
      `${opts.month} মাসের চাঁদা ${amountStr} এখনো পরিশোধ হয়নি।`,
      `পরিশোধ করতে লগইন করুন: ${opts.loginUrl}`,
      '',
      'আল মাকাম ফাউন্ডেশন',
    ].join('\n'),
    html: htmlWrap(`
      <p style="color:#374151;font-size:15px">প্রিয় <strong>${opts.memberName}</strong>,</p>
      <p style="color:#374151">আশা করি ভালো আছেন।</p>
      <div style="background:#fef3c7;border:1px solid #fde68a;border-radius:8px;padding:16px;margin:16px 0">
        <p style="margin:0;color:#92400e;font-size:14px">
          <strong>${opts.month} মাসের চাঁদা</strong> এখনো পরিশোধ হয়নি।
        </p>
        <p style="margin:8px 0 0;color:#92400e;font-size:22px;font-weight:bold">${amountStr}</p>
      </div>
      <p style="color:#374151">দয়া করে যত তাড়াতাড়ি সম্ভব পরিশোধ করুন।</p>
      <a href="${opts.loginUrl}"
         style="display:inline-block;padding:12px 24px;background:#1d4ed8;color:#fff;
                border-radius:8px;text-decoration:none;font-weight:600;margin:8px 0">
        এখনই পরিশোধ করুন →
      </a>
      <p style="color:#6b7280;font-size:13px;margin-top:16px">
        bKash: 01685099911 (Send Money)<br>
        ব্যাংক: Sonali Bank, A/C: 1318502000796
      </p>
    `),
  };
}

/** Payment confirmation */
export function paymentConfirmMail(opts: {
  to:         string;
  memberName: string;
  month:      string;
  amount:     number;
  method:     string;
  referenceNo?: string;
}): MailOptions {
  const amountStr = `৳${opts.amount.toLocaleString()}`;
  return {
    to:      opts.to,
    subject: `আল মাকাম ফাউন্ডেশন — ${opts.month} চাঁদা গ্রহণ নিশ্চিত`,
    text: [
      `প্রিয় ${opts.memberName},`,
      '',
      `${opts.month} মাসের চাঁদা ${amountStr} সফলভাবে গ্রহণ করা হয়েছে।`,
      `পদ্ধতি: ${opts.method}`,
      opts.referenceNo ? `রেফারেন্স: ${opts.referenceNo}` : '',
      '',
      'ধন্যবাদ — আল মাকাম ফাউন্ডেশন',
    ].filter(Boolean).join('\n'),
    html: htmlWrap(`
      <p style="color:#374151;font-size:15px">প্রিয় <strong>${opts.memberName}</strong>,</p>
      <div style="background:#d1fae5;border:1px solid #6ee7b7;border-radius:8px;padding:16px;margin:16px 0">
        <p style="margin:0;color:#065f46;font-size:14px">✅ চাঁদা সফলভাবে গ্রহণ করা হয়েছে</p>
        <p style="margin:8px 0 0;color:#065f46;font-size:22px;font-weight:bold">${amountStr}</p>
        <p style="margin:8px 0 0;color:#065f46;font-size:13px">
          মাস: ${opts.month}<br>
          পদ্ধতি: ${opts.method}
          ${opts.referenceNo ? `<br>রেফারেন্স: ${opts.referenceNo}` : ''}
        </p>
      </div>
      <p style="color:#374151">আপনার সহযোগিতার জন্য আন্তরিক ধন্যবাদ।</p>
    `),
  };
}

/** New notice notification */
export function noticeMail(opts: {
  to:        string | string[];
  memberName?: string;
  title:     string;
  body:      string;
  priority:  string;
  loginUrl:  string;
}): MailOptions {
  const priorityLabel = opts.priority === 'URGENT' ? '🚨 জরুরি' : opts.priority === 'IMPORTANT' ? '⚠️ গুরুত্বপূর্ণ' : '📢 নোটিশ';
  return {
    to:      opts.to,
    subject: `আল মাকাম ফাউন্ডেশন — ${priorityLabel}: ${opts.title}`,
    text:    `${opts.title}\n\n${opts.body}\n\nবিস্তারিত দেখুন: ${opts.loginUrl}`,
    html: htmlWrap(`
      <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:12px 16px;margin-bottom:16px">
        <span style="color:#1d4ed8;font-weight:600;font-size:13px">${priorityLabel}</span>
      </div>
      <h3 style="color:#1e293b;margin:0 0 12px">${opts.title}</h3>
      <p style="color:#374151;white-space:pre-wrap;line-height:1.6">${opts.body}</p>
      <a href="${opts.loginUrl}"
         style="display:inline-block;padding:10px 20px;background:#1d4ed8;color:#fff;
                border-radius:8px;text-decoration:none;font-weight:600;margin-top:12px">
        বিস্তারিত দেখুন →
      </a>
    `),
  };
}

/** Registration approved */
export function approvalMail(opts: {
  to:           string;
  memberName:   string;
  membershipNo: string;
  loginUrl:     string;
}): MailOptions {
  return {
    to:      opts.to,
    subject: 'আল মাকাম ফাউন্ডেশন — আপনার সদস্যপদ অনুমোদিত হয়েছে',
    text: [
      `প্রিয় ${opts.memberName},`,
      '',
      'আপনার সদস্যপদ অনুমোদিত হয়েছে।',
      `সদস্য নম্বর: ${opts.membershipNo}`,
      `লগইন করুন: ${opts.loginUrl}`,
    ].join('\n'),
    html: htmlWrap(`
      <p style="color:#374151;font-size:15px">প্রিয় <strong>${opts.memberName}</strong>,</p>
      <div style="background:#d1fae5;border:1px solid #6ee7b7;border-radius:8px;padding:16px;margin:16px 0">
        <p style="margin:0;color:#065f46;font-size:15px">✅ আপনার সদস্যপদ অনুমোদিত হয়েছে!</p>
        <p style="margin:8px 0 0;color:#065f46">
          সদস্য নম্বর: <strong>${opts.membershipNo}</strong>
        </p>
      </div>
      <p style="color:#374151">এখন আপনি লগইন করে আপনার ড্যাশবোর্ড দেখতে পারবেন।</p>
      <a href="${opts.loginUrl}"
         style="display:inline-block;padding:12px 24px;background:#1d4ed8;color:#fff;
                border-radius:8px;text-decoration:none;font-weight:600">
        এখনই লগইন করুন →
      </a>
    `),
  };
}

/** Password reset */
export function passwordResetMail(to: string, resetUrl: string): MailOptions {
  return {
    to,
    subject: 'আল মাকাম ফাউন্ডেশন — পাসওয়ার্ড রিসেট',
    text:    `পাসওয়ার্ড পরিবর্তন করুন: ${resetUrl}\n\nলিংকটি ১৫ মিনিট পর মেয়াদ শেষ হবে।`,
    html: htmlWrap(`
      <p style="color:#374151">আপনি পাসওয়ার্ড রিসেটের অনুরোধ করেছেন।</p>
      <p style="color:#374151">নিচের বাটনে ক্লিক করুন (<strong>১৫ মিনিটের মধ্যে</strong>):</p>
      <a href="${resetUrl}"
         style="display:inline-block;padding:12px 24px;background:#1d4ed8;color:#fff;
                border-radius:8px;text-decoration:none;font-weight:600">
        পাসওয়ার্ড পরিবর্তন করুন
      </a>
      <p style="color:#6b7280;font-size:13px;margin-top:16px">
        আপনি যদি এই অনুরোধ না করে থাকেন তাহলে এই ইমেইলটি উপেক্ষা করুন।
      </p>
    `),
  };
}
