/**
 * Monthly contribution reminder cron job.
 * Triggered by Vercel Cron on the 1st of every month at 9:00 AM.
 * Sends reminder emails to all active members with unpaid contributions.
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../../src/config/prisma';
import { sendMail, contributionReminderMail } from '../../src/utils/mailer';

const MONTH_NAMES_BN = [
  'জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন',
  'জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর',
];

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Security — only allow Vercel Cron or internal calls
  const authHeader = req.headers.authorization;
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const now   = new Date();
  const year  = now.getFullYear();
  const month = now.getMonth() + 1;
  const monthName = MONTH_NAMES_BN[month - 1];
  const loginUrl  = process.env.APP_URL ?? 'https://al-maqam-foundation.vercel.app';

  // Find all active members with email who have pending/partial contributions this month
  const pendingContribs = await prisma.contribution.findMany({
    where: {
      periodYear:  year,
      periodMonth: month,
      status: { in: ['PENDING', 'PARTIAL'] },
      member: {
        status: 'ACTIVE',
        deletedAt: null,
        OR: [
          { email: { not: null } },
          { user: { email: { not: null } } },
        ],
      },
    },
    include: {
      member: {
        select: {
          fullName:  true,
          email:     true,
          user:      { select: { email: true } },
          monthlyContributionAmount: true,
        },
      },
    },
  });

  let sent = 0, failed = 0;

  for (const contrib of pendingContribs) {
    const email = contrib.member.email ?? contrib.member.user?.email;
    if (!email) continue;

    const outstanding = Number(contrib.amountDue) - Number(contrib.amountPaid);

    try {
      await sendMail(contributionReminderMail({
        to:         email,
        memberName: contrib.member.fullName,
        month:      monthName,
        amount:     outstanding,
        loginUrl,
      }));
      sent++;
    } catch {
      failed++;
    }
  }

  return res.json({
    success: true,
    month:   `${monthName} ${year}`,
    sent,
    failed,
    total:   pendingContribs.length,
  });
}
