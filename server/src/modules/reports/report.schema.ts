import { z } from 'zod';
import { ExpenseCategory, ExpenseStatus } from '@prisma/client';

const year  = z.coerce.number().int().min(2000).max(2100);
const month = z.coerce.number().int().min(1).max(12);

export const rangeSchema = z.object({
  query: z.object({
    from:   z.coerce.date().optional(),
    to:     z.coerce.date().optional(),
    format: z.enum(['json', 'excel']).default('json'),
  }),
});

export const periodSchema = z.object({
  query: z.object({
    year,
    month:  month.optional(),
    format: z.enum(['json', 'excel']).default('json'),
  }),
});

export const memberWiseSchema = z.object({
  query: z.object({
    status: z.string().optional(),
    q:      z.string().optional(),
    format: z.enum(['json', 'excel']).default('json'),
  }),
});

export const monthlyReportSchema = z.object({
  query: z.object({
    year,
    month,
    format: z.enum(['json', 'excel']).default('json'),
  }),
});

export const yearlyReportSchema = z.object({
  query: z.object({
    year,
    format: z.enum(['json', 'excel']).default('json'),
  }),
});

export const expenseReportSchema = z.object({
  query: z.object({
    from:     z.coerce.date().optional(),
    to:       z.coerce.date().optional(),
    category: z.nativeEnum(ExpenseCategory).optional(),
    status:   z.nativeEnum(ExpenseStatus).optional(),
    format:   z.enum(['json', 'excel']).default('json'),
  }),
});

export const dueReportSchema = z.object({
  query: z.object({
    year:   year.optional(),
    month:  month.optional(),
    format: z.enum(['json', 'excel']).default('json'),
  }),
});
