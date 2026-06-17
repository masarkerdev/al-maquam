/**
 * Mailer utility — Al Maqam Foundation
 * Uses Resend for reliable email delivery on Vercel.
 */

import { env } from '../config/env';

export interface MailOptions {
  to:      string | string[];
  subject: string;
  text:    string;
  html:    string;
}

export async function sendMail(opts: MailOptions): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.warn('[mailer] RESEND_API_KEY not set — email not sent');
    return;
  }

  const to = Array.isArray(opts.to) ? opts.to : [opts.to];
  const from = process.env.RESEND_FROM ?? 'Al Maqam Foundation <onboarding@resend.dev>';

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to,
        subject: opts.subject,
        text:    opts.text,
        html:    opts.html,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('[mailer] Resend error:', error);
    } else {
      console.log('[mailer] Email sent to', to[0]);
    }
  } catch (err) {
    console.error('[mailer] Failed to send email:', err);
  }
}

// ── Email templates ───────────────────────────────────────────────────────────

function htmlWrap(body: string): string {
  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;background:#f9fafb">
  <div style="background:#1e293b;padding:20px;border-radius:8px 8px 0 0;text-align:center">
    <h2 style="color:#f59e0b;margin:0">আল মাকাম ফাউন্ডেশন</h2>
    <p style="color:#94a3b8;margin:4px 0 0;font-size:13px">মানবতার সেবায় নিয়োজিত</p>
  </div>
  <div style="background:#fff;padding:24px;border-radius:0 0 8px 8px;border:1px solid #e2e8f0">
    ${body}
    <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0">
    <p style="color:#94a3b8;font-size:12px;text-align:center;margin:0">
      Al Maqam Foundation · Olua, Brahmanpara, Cumilla
    </p>
  </div>
</body>
</html>`;
}

export function contributionReminderMail(opts: {
  to: string;
  memberName: string;
  month: string;
  amount: number;
  loginUrl: string;
}): MailOptions {
  return {
    to:      opts.to,
    subject: `আল মাকাম ফাউন্ডেশন — ${opts.month} মাসের চাঁদা পরিশোধ করুন`,
    text:    `প্রিয় ${opts.memberName},\n\n${opts.month} মাসের চাঁদা ৳${opts.amount} এখনো পরিশোধ হয়নি।\nলগইন করুন: ${opts.loginUrl}`,
    html:    htmlWrap(`
      <p style="color:#374151">প্রিয় <strong>${opts.memberName}</strong>,</p>
      <div style="background:#fef3c7;border:1px solid #fcd34d;border-radius:8px;padding:16px;margin:16px 0">
        <p style="margin:0;color:#92400e">⚠️ ${opts.month} মাসের চাঁদা এখনো পরিশোধ হয়নি।</p>
        <p style="margin:8px 0 0;color:#92400e;font-size:20px;font-weight:bold">৳${opts.amount}</p>
      </div>
      <a href="${opts.loginUrl}" style="display:inline-block;padding:12px 24px;background:#1d4ed8;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">এখনই পরিশোধ করুন →</a>
    `),
  };
}

export function paymentConfirmMail(opts: {
  to: string;
  memberName: string;
  amount: number;
  month: string;
  membershipNo: string;
}): MailOptions {
  return {
    to:      opts.to,
    subject: 'আল মাকাম ফাউন্ডেশন — চাঁদা গ্রহণ নিশ্চিত',
    text:    `প্রিয় ${opts.memberName},\n\n${opts.month} মাসের ৳${opts.amount} চাঁদা গ্রহণ করা হয়েছে।\nসদস্য নম্বর: ${opts.membershipNo}`,
    html:    htmlWrap(`
      <p style="color:#374151">প্রিয় <strong>${opts.memberName}</strong>,</p>
      <div style="background:#d1fae5;border:1px solid #6ee7b7;border-radius:8px;padding:16px;margin:16px 0">
        <p style="margin:0;color:#065f46">✅ ${opts.month} মাসের চাঁদা গ্রহণ করা হয়েছে।</p>
        <p style="margin:8px 0 0;color:#065f46;font-size:20px;font-weight:bold">৳${opts.amount}</p>
      </div>
      <p style="color:#374151">সদস্য নম্বর: <strong>${opts.membershipNo}</strong></p>
    `),
  };
}

export function noticeMail(opts: {
  to: string | string[];
  title: string;
  body: string;
  priority: string;
  loginUrl: string;
}): MailOptions {
  const color = opts.priority === 'URGENT' ? '#dc2626' : opts.priority === 'IMPORTANT' ? '#d97706' : '#2563eb';
  return {
    to:      opts.to,
    subject: `আল মাকাম ফাউন্ডেশন — ${opts.title}`,
    text:    `${opts.title}\n\n${opts.body}\n\nলগইন করুন: ${opts.loginUrl}`,
    html:    htmlWrap(`
      <div style="border-left:4px solid ${color};padding-left:16px;margin:16px 0">
        <h3 style="margin:0;color:${color}">${opts.title}</h3>
      </div>
      <p style="color:#374151">${opts.body}</p>
      <a href="${opts.loginUrl}" style="display:inline-block;padding:12px 24px;background:#1d4ed8;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">বিস্তারিত দেখুন →</a>
    `),
  };
}

export function approvalMail(opts: {
  to: string;
  memberName: string;
  membershipNo: string;
  loginUrl: string;
}): MailOptions {
  return {
    to:      opts.to,
    subject: 'আল মাকাম ফাউন্ডেশন — আপনার সদস্যপদ অনুমোদিত হয়েছে',
    text:    `প্রিয় ${opts.memberName},\n\nআপনার সদস্যপদ অনুমোদিত হয়েছে।\nসদস্য নম্বর: ${opts.membershipNo}\nলগইন করুন: ${opts.loginUrl}`,
    html:    htmlWrap(`
      <p style="color:#374151">প্রিয় <strong>${opts.memberName}</strong>,</p>
      <div style="background:#d1fae5;border:1px solid #6ee7b7;border-radius:8px;padding:16px;margin:16px 0">
        <p style="margin:0;color:#065f46;font-size:15px">✅ আপনার সদস্যপদ অনুমোদিত হয়েছে!</p>
        <p style="margin:8px 0 0;color:#065f46">সদস্য নম্বর: <strong>${opts.membershipNo}</strong></p>
      </div>
      <p style="color:#374151">এখন আপনি লগইন করে আপনার ড্যাশবোর্ড দেখতে পারবেন।</p>
      <a href="${opts.loginUrl}" style="display:inline-block;padding:12px 24px;background:#1d4ed8;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">এখনই লগইন করুন →</a>
    `),
  };
}

export function passwordResetMail(to: string, resetUrl: string): MailOptions {
  return {
    to,
    subject: 'আল মাকাম ফাউন্ডেশন — পাসওয়ার্ড রিসেট',
    text:    `পাসওয়ার্ড রিসেট করতে এই লিংকে যান: ${resetUrl}`,
    html:    htmlWrap(`
      <p style="color:#374151">আপনার পাসওয়ার্ড রিসেট করতে নিচের বোতামে ক্লিক করুন।</p>
      <a href="${resetUrl}" style="display:inline-block;padding:12px 24px;background:#dc2626;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">পাসওয়ার্ড রিসেট করুন →</a>
      <p style="color:#94a3b8;font-size:12px;margin-top:16px">এই লিংক ১৫ মিনিট পর মেয়াদ শেষ হবে।</p>
    `),
  };
}
