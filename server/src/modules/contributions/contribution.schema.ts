/**
 * Contribution validation schemas
 * Business rule: MONTHLY_RATE = 5 000 BDT (fixed)
 */

import { z } from 'zod';
import { ContributionStatus, PaymentMethod } from '@prisma/client';

const MONTHLY_RATE_DEFAULT = 5_000; // BDT — matches service constant
const CURRENT_YEAR = new Date().getFullYear();

// ── Reusable field atoms ──────────────────────────────────────────────────────

const uuidParam   = z.string().uuid('Invalid ID');
const periodYear  = z.coerce.number().int().min(2000).max(CURRENT_YEAR + 1);
const periodMonth = z.coerce.number().int().min(1).max(12);

// ── 1. Add single contribution ────────────────────────────────────────────────

export const addContributionSchema = z.object({
  body: z.object({
    memberId:     z.string().uuid('Invalid member ID'),
    periodYear,
    periodMonth,
    /** Defaults to the fixed monthly rate; admin may override for exceptional cases. */
    amountDue:    z.coerce.number().positive().default(MONTHLY_RATE_DEFAULT),
    note:         z.string().trim().optional(),
  }),
});

// ── 2. Bulk-generate for all active members ───────────────────────────────────

export const generateSchema = z.object({
  body: z.object({
    year:  periodYear,
    month: periodMonth,
    /** Override the default rate for this generation run (rare). */
    amountDue: z.coerce.number().positive().optional(),
  }),
});

// ── 3. List / filter ─────────────────────────────────────────────────────────

export const listContributionsSchema = z.object({
  query: z.object({
    page:     z.coerce.number().int().min(1).default(1),
    limit:    z.coerce.number().int().min(1).max(100).default(20),
    year:     periodYear.optional(),
    month:    periodMonth.optional(),
    status:   z.nativeEnum(ContributionStatus).optional(),
    memberId: z.string().uuid().optional(),
    /** 'true' → only unpaid; 'false' → only fully paid */
    unpaid:   z.enum(['true', 'false']).optional(),
  }),
});

// ── 4. Record a payment ───────────────────────────────────────────────────────

export const paySchema = z.object({
  params: z.object({ id: uuidParam }),
  body: z
    .object({
      amount:        z.coerce.number().positive('Payment amount must be positive'),
      paymentMethod: z.nativeEnum(PaymentMethod).default(PaymentMethod.CASH),
      referenceNo:   z.string().trim().optional(),
      note:          z.string().trim().optional(),
      paidAt:        z.coerce.date().optional(),
    })
    .refine((d) => d.amount <= MONTHLY_RATE_DEFAULT * 12, {
      // Sanity cap: no single payment > one year's worth
      message: `Payment amount seems unreasonably large (max ${MONTHLY_RATE_DEFAULT * 12} BDT)`,
      path: ['amount'],
    }),
});

// ── 5. Admin edit ─────────────────────────────────────────────────────────────

export const updateContributionSchema = z.object({
  params: z.object({ id: uuidParam }),
  body: z
    .object({
      amountDue:     z.coerce.number().positive().optional(),
      amountPaid:    z.coerce.number().nonnegative().optional(),
      paymentMethod: z.nativeEnum(PaymentMethod).optional(),
      referenceNo:   z.string().trim().optional(),
      paidAt:        z.coerce.date().optional().nullable(),
      note:          z.string().trim().optional(),
    })
    .refine(
      (d) => Object.values(d).some((v) => v !== undefined),
      { message: 'At least one field is required for update' },
    ),
});

// ── 6. Waive ──────────────────────────────────────────────────────────────────

export const waiveSchema = z.object({
  params: z.object({ id: uuidParam }),
  body: z.object({
    reason: z.string().trim().min(1, 'Please state a reason for waiving').optional(),
  }),
});

// ── 7. ID-only param routes ───────────────────────────────────────────────────

export const contributionIdSchema = z.object({
  params: z.object({ id: uuidParam }),
});

// ── 8. Monthly report ─────────────────────────────────────────────────────────

export const monthlyReportSchema = z.object({
  query: z.object({
    year:  periodYear,
    month: periodMonth,
  }),
});

// ── 9. Due summary (all members' cumulative dues) ─────────────────────────────

export const dueSummarySchema = z.object({
  query: z.object({
    /** Calculate dues up to this year/month (defaults to current month). */
    upToYear:  periodYear.optional(),
    upToMonth: periodMonth.optional(),
    /** Filter by member status: 'OVERDUE' | 'PARTIAL' | 'CLEAR' */
    status:    z.enum(['OVERDUE', 'PARTIAL', 'CLEAR']).optional(),
  }),
});

// ── 10. Member due (single-member view) ───────────────────────────────────────

export const memberDueSchema = z.object({
  params: z.object({ memberId: uuidParam }),
  query: z.object({
    upToYear:  periodYear.optional(),
    upToMonth: periodMonth.optional(),
  }),
});

// ── 11. Defaulters ────────────────────────────────────────────────────────────

export const defaultersSchema = z.object({
  query: z.object({
    year:  periodYear.optional(),
    month: periodMonth.optional(),
  }),
});

// ── Inferred types ────────────────────────────────────────────────────────────

export type AddContributionInput  = z.infer<typeof addContributionSchema>['body'];
export type GenerateInput         = z.infer<typeof generateSchema>['body'];
export type ListContributionsQuery = z.infer<typeof listContributionsSchema>['query'];
export type PayInput              = z.infer<typeof paySchema>['body'];
export type UpdateContributionInput = z.infer<typeof updateContributionSchema>['body'];
