/**
 * Member validation schemas
 */

import { z } from 'zod';
import { MemberStatus } from '@prisma/client';

// ── Shared field definitions ──────────────────────────────────────────────────

/**
 * Convert Bengali (০-৯) and Arabic-Indic digits to ASCII so phone numbers typed
 * or already stored in Bengali (০১৬৮৫…) still validate and persist consistently.
 */
const toAsciiDigits = (v: unknown): unknown => {
  if (typeof v !== 'string') return v;
  return v
    .replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d).toString())
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d).toString());
};

const membershipNo = z.string().min(1, 'Membership number is required').trim().toUpperCase();
const fullName     = z.string().min(2, 'Full name must be at least 2 characters').trim();
const phone        = z.preprocess(
  toAsciiDigits,
  z.string().min(11, 'Enter a valid phone number').regex(/^\+?[\d\s-]{11,15}$/, 'Invalid phone format'),
);
const email        = z.string().email('Invalid email').toLowerCase().trim().optional();
const address      = z.string().trim().optional();
const joinDate     = z.coerce.date();
const monthlyAmt   = z.coerce.number({ invalid_type_error: 'Amount must be a number' }).nonnegative('Amount must be ≥ 0');
const status       = z.nativeEnum(MemberStatus);
const photoUrl     = z.string().url().optional().nullable();
const userId       = z.string().uuid().optional();
const uuidParam    = z.string().uuid('Invalid ID');

// Nominee — all optional, informational
const nomineeName     = z.string().trim().optional();
const nomineeRelation = z.string().trim().optional();
const nomineePhone    = z.preprocess(toAsciiDigits, z.string().trim().optional());
const nomineeNid      = z.preprocess(toAsciiDigits, z.string().trim().optional());

// ── Create ────────────────────────────────────────────────────────────────────

export const createMemberSchema = z.object({
  body: z
    .object({
      membershipNo,
      fullName,
      phone,
      email,
      address,
      joinDate,
      monthlyContributionAmount: monthlyAmt,
      status: status.default(MemberStatus.ACTIVE),
      photoUrl,
      userId,
      nomineeName,
      nomineeRelation,
      nomineePhone,
      nomineeNid,
      // Optional portal-account creation in the same request
      createAccount:   z.coerce.boolean().optional(),
      accountEmail:    z.string().email('Invalid account email').optional(),
      accountPassword: z.string().min(8, 'Account password must be ≥ 8 chars').optional(),
    })
    .refine(
      (d) => !d.createAccount || (!!d.accountEmail && !!d.accountPassword),
      { message: 'accountEmail and accountPassword are required when createAccount is true' },
    ),
});

// ── Update (all fields optional) ──────────────────────────────────────────────

export const updateMemberSchema = z.object({
  params: z.object({ id: uuidParam }),
  body: z.object({
    fullName:                  fullName.optional(),
    phone:                     phone.optional(),
    email,
    address,
    joinDate:                  z.coerce.date().optional(),
    monthlyContributionAmount: monthlyAmt.optional(),
    status:                    status.optional(),
    photoUrl,
    userId,
    nomineeName,
    nomineeRelation,
    nomineePhone,
    nomineeNid,
  }),
});

// ── List / search / filter ────────────────────────────────────────────────────

export const listMembersSchema = z.object({
  query: z.object({
    // Pagination
    page:  z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),

    // Full-text search (hits fullName, membershipNo, phone, email)
    q: z.string().trim().optional(),

    // Filters
    status:     status.optional(),
    from:       z.coerce.date().optional(),          // joinDate >=
    to:         z.coerce.date().optional(),          // joinDate <=
    minAmount:  z.coerce.number().nonnegative().optional(),
    maxAmount:  z.coerce.number().nonnegative().optional(),
    hasPhoto:   z.enum(['true', 'false']).optional(),
    hasAccount: z.enum(['true', 'false']).optional(),
    deleted:    z.enum(['true', 'false']).optional(), // show soft-deleted (admin)

    // Sorting
    sortBy:    z.enum(['fullName', 'membershipNo', 'joinDate', 'monthlyContributionAmount', 'createdAt']).default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).default('desc'),
  }),
});

// ── Auto-complete search (slim, for dropdowns) ────────────────────────────────

export const searchMembersSchema = z.object({
  query: z.object({
    q:     z.string().min(1, 'Search query required').trim(),
    limit: z.coerce.number().int().min(1).max(20).default(10),
  }),
});

// ── Restore (admin only) ──────────────────────────────────────────────────────

export const memberIdSchema = z.object({
  params: z.object({ id: uuidParam }),
});

// ── Change status ─────────────────────────────────────────────────────────────

export const changeStatusSchema = z.object({
  params: z.object({ id: uuidParam }),
  body: z.object({
    status,
    reason: z.string().trim().optional(),
  }),
});

// ── Contribution list on member ───────────────────────────────────────────────

export const memberContributionsSchema = z.object({
  params: z.object({ id: uuidParam }),
  query: z.object({
    page:  z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(24),
    year:  z.coerce.number().int().optional(),
  }),
});

// ── Inferred types ────────────────────────────────────────────────────────────

export type CreateMemberInput  = z.infer<typeof createMemberSchema>['body'];
export type UpdateMemberInput  = z.infer<typeof updateMemberSchema>['body'];
export type ListMembersQuery   = z.infer<typeof listMembersSchema>['query'];
export type SearchMembersQuery = z.infer<typeof searchMembersSchema>['query'];
