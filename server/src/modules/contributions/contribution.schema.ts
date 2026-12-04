/**
 * Contribution validation schemas
 * Business rule: MONTHLY_RATE = 5 000 BDT (fixed) for regular monthly চাঁদা.
 * SPECIAL collections (বিশেষ সংগ্রহ) use their own per-head amount + a title.
 */

import { z } from 'zod';
import { ContributionStatus, ContributionType, PaymentMethod } from '@prisma/client';

const MONTHLY_RATE_DEFAULT = 5_000; // BDT — matches service constant
const CURRENT_YEAR = new Date().getFullYear();

// Sanity cap for a single recorded payment (catches typos; special collections
// can be large, so this is generous).
const MAX_SINGLE_PAYMENT = 1_000_000; // 10 lakh BDT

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
    /** MONTHLY (default) or SPECIAL. */
    type:         z.nativeEnum(ContributionType).optional(),
    /** Required (non-empty) when type = SPECIAL; ignored for MONTHLY. */
    title:        z.string().trim().max(120).optional(),
    note:         z.string().trim().optional(),
  }).refine(
    (d) => d.type !== ContributionType.SPECIAL || (!!d.title && d.title.length > 0),
    { message: 'বিশেষ সংগ্রহের জন্য একটি নাম (title) দিতে হবে', path: ['title'] },
  ),
});

// ── 2. Bulk-generate MONTHLY for all active members ───────────────────────────

export const generateSchema = z.object({
  body: z.object({
    year:  periodYear,
    month: periodMonth,
    /** Override the default rate for this generation run (rare). */
    amountDue: z.coerce.number().positive().optional(),
  }),
});

// ── 2b. Bulk-generate a SPECIAL collection for all active members ─────────────

export const generateSpecialSchema = z.object({
  body: z.object({
    year:   periodYear,
    month:  periodMonth,
    /** Collection name, e.g. "ডিসেম্বর বিশেষ সংগ্রহ". */
    title:  z.string().trim().min(1, 'সংগ্রহের নাম দিন').max(120),
    /** Per-member amount for this collection. */
    amountDue: z.coerce.number().positive('জনপ্রতি পরিমাণ দিন'),
  }),
});

// ── 2c. Special collections report (grouped) ──────────────────────────────────

export const specialCollectionsSchema = z.object({
  query: z.object({
    year:  periodYear.optional(),
    month: periodMonth.optional(),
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
    type:     z.nativeEnum(ContributionType).optional(),
    title:    z.string().trim().optional(),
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
    .refine((d) => d.amount <= MAX_SINGLE_PAYMENT, {
      // Sanity cap: catches accidental extra zeros.
      message: `পরিমাণ অস্বাভাবিক বড় মনে হচ্ছে (সর্বোচ্চ ${MAX_SINGLE_PAYMENT} BDT)`,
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
      title:         z.string().trim().max(120).optional(),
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

// ── 6b. Reject a member-submitted payment ─────────────────────────────────────

export const rejectPaymentSchema = z.object({
  params: z.object({ id: uuidParam }),
  body: z.object({
    reason: z.string().trim().max(300).optional(),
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

export type AddContributionInput    = z.infer<typeof addContributionSchema>['body'];
export type GenerateInput            = z.infer<typeof generateSchema>['body'];
export type GenerateSpecialInput     = z.infer<typeof generateSpecialSchema>['body'];
export type ListContributionsQuery   = z.infer<typeof listContributionsSchema>['query'];
export type PayInput                 = z.infer<typeof paySchema>['body'];
export type UpdateContributionInput  = z.infer<typeof updateContributionSchema>['body'];
