/**
 * Expense validation schemas
 */

import { z } from 'zod';
import { ExpenseCategory, ExpenseStatus } from '@prisma/client';

const uuidParam  = z.string().uuid('Invalid ID');
const YEAR_NOW   = new Date().getFullYear();

// ── 1. Create ─────────────────────────────────────────────────────────────────

export const createExpenseSchema = z.object({
  body: z.object({
    category:    z.nativeEnum(ExpenseCategory),
    title:       z.string().min(1, 'Title is required').max(200).trim(),
    description: z.string().max(2000).trim().optional(),
    amount:      z.coerce.number().positive('Amount must be positive'),
    expenseDate: z.coerce.date(),
    receiptUrl:  z.string().url('Invalid receipt URL').optional(),
  }),
});

// ── 2. Update (only PENDING expenses) ────────────────────────────────────────

export const updateExpenseSchema = z.object({
  params: z.object({ id: uuidParam }),
  body: z
    .object({
      category:    z.nativeEnum(ExpenseCategory).optional(),
      title:       z.string().min(1).max(200).trim().optional(),
      description: z.string().max(2000).trim().optional(),
      amount:      z.coerce.number().positive().optional(),
      expenseDate: z.coerce.date().optional(),
      receiptUrl:  z.string().url().optional().nullable(),
    })
    .refine((d) => Object.values(d).some((v) => v !== undefined), {
      message: 'At least one field is required',
    }),
});

// ── 3. List / filter / search ─────────────────────────────────────────────────

export const listExpensesSchema = z.object({
  query: z.object({
    page:           z.coerce.number().int().min(1).default(1),
    limit:          z.coerce.number().int().min(1).max(100).default(20),
    status:         z.nativeEnum(ExpenseStatus).optional(),
    category:       z.nativeEnum(ExpenseCategory).optional(),
    from:           z.coerce.date().optional(),
    to:             z.coerce.date().optional(),
    minAmount:      z.coerce.number().nonnegative().optional(),
    maxAmount:      z.coerce.number().positive().optional(),
    search:         z.string().trim().optional(),
    requestedById:  z.string().uuid().optional(),
    sortBy:         z.enum(['expenseDate','amount','createdAt','category','status','title']).default('expenseDate'),
    sortOrder:      z.enum(['asc','desc']).default('desc'),
  }),
});

// ── 4. Approve / reject ───────────────────────────────────────────────────────

export const expenseIdSchema = z.object({
  params: z.object({ id: uuidParam }),
});

export const rejectSchema = z.object({
  params: z.object({ id: uuidParam }),
  body: z.object({
    reason: z.string().trim().min(1, 'Please provide a rejection reason').optional(),
  }),
});

// ── 5. Mark as paid ───────────────────────────────────────────────────────────

export const markPaidSchema = z.object({
  params: z.object({ id: uuidParam }),
  body: z.object({
    paidAt: z.coerce.date().optional(),
    note:   z.string().trim().optional(),
  }),
});

// ── 6. Monthly report ─────────────────────────────────────────────────────────

export const monthlyReportSchema = z.object({
  query: z.object({
    year:  z.coerce.number().int().min(2000).max(YEAR_NOW + 1),
    month: z.coerce.number().int().min(1).max(12),
  }),
});

// ── 7. Yearly report ──────────────────────────────────────────────────────────

export const yearlyReportSchema = z.object({
  query: z.object({
    year: z.coerce.number().int().min(2000).max(YEAR_NOW + 1),
    /** Include only approved+paid in totals (default: true) */
    approvedOnly: z.coerce.boolean().default(true),
  }),
});

// ── Inferred types ────────────────────────────────────────────────────────────

export type CreateExpenseInput  = z.infer<typeof createExpenseSchema>['body'];
export type UpdateExpenseInput  = z.infer<typeof updateExpenseSchema>['body'];
export type ListExpensesQuery   = z.infer<typeof listExpensesSchema>['query'];
export type MonthlyReportQuery  = z.infer<typeof monthlyReportSchema>['query'];
export type YearlyReportQuery   = z.infer<typeof yearlyReportSchema>['query'];
