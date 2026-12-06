/**
 * Contribution service
 * ─────────────────────────────────────────────────────────────────────────────
 * Business rule (Foundation policy):
 *   MONTHLY_RATE = 5 000 BDT  (fixed, applies to every active member)
 *   Expected total = Months Since Joining × 5 000
 *
 * "Months Since Joining" is the number of complete calendar months from the
 * member's join month up to and including the target month.
 * Example: joined Jan 2024, calculating for Mar 2024 → 3 months → 15 000 BDT
 *
 * Two kinds of contribution share this table:
 *   • MONTHLY  — the regular monthly চাঁদা (title = "")
 *   • SPECIAL  — a one-off বিশেষ সংগ্রহ   (title = collection name)
 * The MONTHLY-only reports (monthlyReport, dueSummary, memberDue, defaulters)
 * are ALWAYS scoped to type = MONTHLY so special-collection money never leaks
 * into the monthly due/outstanding maths.
 */

import {
  ActivityAction,
  ContributionStatus,
  ContributionType,
  NoticeAudience,
  NoticePriority,
  PaymentMethod,
  Prisma,
} from '@prisma/client';
import { sendMail, paymentConfirmMail } from '../../utils/mailer';
import { prisma }      from '../../config/prisma';
import { AppError }    from '../../utils/AppError';
import { getPagination, buildMeta } from '../../utils/pagination';
import { logActivity } from '../../utils/activityLog';
import type {
  AddContributionInput,
  GenerateInput,
  GenerateSpecialInput,
  PayInput,
  UpdateContributionInput,
} from './contribution.schema';

// ── Constants ─────────────────────────────────────────────────────────────────

export const MONTHLY_RATE = 5_000; // BDT — default / fallback only

/**
 * Configured monthly rate from the Settings page (single source of truth).
 * Falls back to MONTHLY_RATE if no valid setting is stored.
 */
export interface RateSchedule {
  base:   number;                              // rate before the earliest scheduled change
  points: { ym: number; rate: number }[];      // sorted ascending; ym = year*12 + (month-1)
}

/**
 * Loads the full date-effective rate schedule.
 * base = Setting.monthlyRate (the starting rate); points = MonthlyRate rows.
 */
export async function getRateSchedule(): Promise<RateSchedule> {
  const setting = await prisma.setting.findFirst({ select: { monthlyRate: true } });
  const baseVal = setting ? Number(setting.monthlyRate) : MONTHLY_RATE;
  const base    = Number.isFinite(baseVal) && baseVal > 0 ? baseVal : MONTHLY_RATE;

  let points: { ym: number; rate: number }[] = [];
  try {
    const rows = await prisma.monthlyRate.findMany({
      orderBy: [{ effectiveYear: 'asc' }, { effectiveMonth: 'asc' }],
    });
    points = rows.map((r) => ({
      ym:   r.effectiveYear * 12 + (r.effectiveMonth - 1),
      rate: Number(r.rate),
    }));
  } catch {
    // monthly_rates টেবিল এখনো তৈরি হয়নি — শুধু ভিত্তি হারে চলবে (পুরনো আচরণ)
    points = [];
  }
  return { base, points };
}

/** The effective rate for a specific year/month, per the schedule. */
export function rateAt(schedule: RateSchedule, year: number, month: number): number {
  const ym = year * 12 + (month - 1);
  let rate = schedule.base;
  for (const p of schedule.points) {
    if (p.ym <= ym) rate = p.rate;
    else break;
  }
  return Number.isFinite(rate) && rate > 0 ? rate : MONTHLY_RATE;
}

/** Sum of each month's own effective rate, from the member's join month to (toYear,toMonth) inclusive. */
export function expectedUpTo(
  schedule: RateSchedule,
  joinDate: Date,
  toYear: number,
  toMonth: number,
): number {
  const jYm  = joinDate.getFullYear() * 12 + joinDate.getMonth(); // getMonth() is 0-based
  const toYm = toYear * 12 + (toMonth - 1);
  let total = 0;
  for (let ym = jYm; ym <= toYm; ym++) {
    total += rateAt(schedule, Math.floor(ym / 12), (ym % 12) + 1);
  }
  return total;
}

/** The current month's effective rate (used for new-chada defaults & the member widget). */
export async function getMonthlyRate(): Promise<number> {
  const schedule = await getRateSchedule();
  const now = new Date();
  return rateAt(schedule, now.getFullYear(), now.getMonth() + 1);
}

const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

// ── Pure helpers ──────────────────────────────────────────────────────────────

/**
 * Number of calendar months from the member's join month to toYear/toMonth
 * (both endpoints inclusive).
 * Returns 0 if toYear/toMonth is before the join month.
 */
export function monthsElapsed(joinDate: Date, toYear: number, toMonth: number): number {
  const jYear  = joinDate.getFullYear();
  const jMonth = joinDate.getMonth() + 1; // convert 0-based → 1-based
  return Math.max(0, (toYear - jYear) * 12 + (toMonth - jMonth) + 1);
}

/**
 * Expected total contribution in BDT for a member up to a given month.
 * Expected = monthsElapsed × MONTHLY_RATE
 */
export function expectedAmount(joinDate: Date, toYear: number, toMonth: number): number {
  return monthsElapsed(joinDate, toYear, toMonth) * MONTHLY_RATE;
}

/** Derive ContributionStatus from paid vs. due amounts. */
function deriveStatus(paid: number, due: number): ContributionStatus {
  if (paid <= 0)       return ContributionStatus.PENDING;
  if (paid <  due)     return ContributionStatus.PARTIAL;
  return ContributionStatus.PAID;
}

/** Last calendar day of a given year/month. */
function lastDayOfMonth(year: number, month: number): Date {
  return new Date(year, month, 0); // day-0 of next month = last day of this month
}

// ── Member-include shapes ─────────────────────────────────────────────────────

const MEMBER_CARD = {
  select: {
    id:           true,
    membershipNo: true,
    fullName:     true,
    phone:        true,
    email:        true,
    joinDate:     true,
  },
} as const;

// ── Service ───────────────────────────────────────────────────────────────────

export const contributionService = {

  // ──────────────────────────── Add single contribution ──────────────────────

  /**
   * Create one contribution row for a specific member + period.
   * The unique constraint (member, year, month, title) prevents duplicates.
   * amountDue defaults to MONTHLY_RATE; admin can override.
   * type defaults to MONTHLY; a SPECIAL row must carry a title.
   */
  async add(input: AddContributionInput, recordedById: string) {
    // Verify member exists and is active
    const member = await prisma.memberProfile.findFirst({
      where: { id: input.memberId, deletedAt: null },
      select: { id: true, fullName: true, status: true, joinDate: true },
    });
    if (!member) throw AppError.notFound('Member not found');

    // Guard: member must have joined on or before the target period
    const joinYear  = member.joinDate.getFullYear();
    const joinMonth = member.joinDate.getMonth() + 1;
    if (
      input.periodYear < joinYear ||
      (input.periodYear === joinYear && input.periodMonth < joinMonth)
    ) {
      throw AppError.badRequest(
        `Member joined in ${MONTH_NAMES[joinMonth - 1]} ${joinYear} — ` +
        `cannot add a contribution for an earlier period`,
      );
    }

    const type  = input.type ?? ContributionType.MONTHLY;
    const title = type === ContributionType.SPECIAL ? (input.title ?? '').trim() : '';

    const contribution = await prisma.contribution.create({
      data: {
        memberId:     input.memberId,
        periodYear:   input.periodYear,
        periodMonth:  input.periodMonth,
        type,
        title,
        amountDue:    input.amountDue ?? rateAt(await getRateSchedule(), Number(input.periodYear), Number(input.periodMonth)),
        amountPaid:   0,
        status:       ContributionStatus.PENDING,
        note:         input.note,
        recordedById,
      },
      include: { member: MEMBER_CARD },
    });

    await logActivity({
      userId: recordedById,
      action: ActivityAction.CREATE,
      entity: 'Contribution',
      entityId: contribution.id,
      changes: { period: `${input.periodYear}-${input.periodMonth}`, memberId: input.memberId, type, title },
    });

    return contribution;
  },

  // ─────────────────────────── Bulk generate for a month ─────────────────────

  /**
   * Generate one MONTHLY contribution row (5 000 BDT) for every ACTIVE member
   * whose joinDate is on or before the last day of the target month.
   * Idempotent: rows that already exist are silently skipped.
   */
  async generate(input: GenerateInput, recordedById: string) {
    const rate       = input.amountDue ?? rateAt(await getRateSchedule(), Number(input.periodYear), Number(input.periodMonth));

    const members = await prisma.memberProfile.findMany({
      where: {
        status:    'ACTIVE',
        deletedAt: null,
        // No joinDate filter — admin can generate for any month
      },
      select: { id: true },
    });

    if (members.length === 0) {
      return { created: 0, skipped: 0, rate, eligible: 0 };
    }

    const data = members.map((m) => ({
      memberId:    m.id,
      periodYear:  input.year,
      periodMonth: input.month,
      type:        ContributionType.MONTHLY,
      title:       '',
      amountDue:   rate,
      recordedById,
    }));

    const result = await prisma.contribution.createMany({ data, skipDuplicates: true });

    await logActivity({
      userId: recordedById,
      action: ActivityAction.CREATE,
      entity: 'Contribution',
      changes: {
        period:  `${input.year}-${input.month}`,
        created: result.count,
        rate,
      },
    });

    // Notify members with a published notice whenever new monthly চাঁদা is created.
    if (result.count > 0) {
      try {
        await prisma.notice.create({
          data: {
            title:       `নতুন মাসিক চাঁদা — ${MONTH_NAMES[input.month - 1]} ${input.year}`,
            body:        `${MONTH_NAMES[input.month - 1]} ${input.year} মাসের চাঁদা তৈরি হয়েছে — জনপ্রতি ৳${rate}। অনুগ্রহ করে ড্যাশবোর্ডের "বকেয়া চাঁদা" থেকে পরিশোধ করুন।`,
            audience:    NoticeAudience.MEMBERS,
            priority:    NoticePriority.NORMAL,
            isPublished: true,
            publishedAt: new Date(),
            createdById: recordedById,
          },
        });
      } catch { /* notice failure must not block generation */ }
    }

    return {
      created:  result.count,
      skipped:  members.length - result.count,
      rate,
      eligible: members.length,
    };
  },

  // ───────────────── Bulk generate a SPECIAL collection for a month ───────────

  /**
   * Generate one SPECIAL contribution row (per-head amount) for every ACTIVE
   * member, tagged with a collection title (e.g. "ডিসেম্বর বিশেষ সংগ্রহ").
   * Idempotent per (member, year, month, title): re-running the same named
   * collection skips existing rows.
   */
  async generateSpecial(input: GenerateSpecialInput, recordedById: string) {
    const title = input.title.trim();
    if (!title) throw AppError.badRequest('সংগ্রহের নাম দিতে হবে');

    const members = await prisma.memberProfile.findMany({
      where: { status: 'ACTIVE', deletedAt: null },
      select: { id: true },
    });

    if (members.length === 0) {
      return { created: 0, skipped: 0, amountDue: input.amountDue, eligible: 0, title };
    }

    const data = members.map((m) => ({
      memberId:    m.id,
      periodYear:  input.year,
      periodMonth: input.month,
      type:        ContributionType.SPECIAL,
      title,
      amountDue:   input.amountDue,
      amountPaid:  0,
      status:      ContributionStatus.PENDING,
      recordedById,
    }));

    const result = await prisma.contribution.createMany({ data, skipDuplicates: true });

    await logActivity({
      userId: recordedById,
      action: ActivityAction.CREATE,
      entity: 'Contribution',
      changes: {
        event:    'special-collection',
        title,
        period:   `${input.year}-${input.month}`,
        created:  result.count,
        amountDue: input.amountDue,
      },
    });

    // Notify members with a published notice (shows on their dashboard notice board).
    if (result.count > 0) {
      try {
        await prisma.notice.create({
          data: {
            title:       `নতুন বিশেষ সংগ্রহ: ${title}`,
            body:        `${MONTH_NAMES[input.month - 1]} ${input.year} — জনপ্রতি ৳${input.amountDue}। অনুগ্রহ করে ড্যাশবোর্ডের "বকেয়া চাঁদা" থেকে পরিশোধ করুন।`,
            audience:    NoticeAudience.MEMBERS,
            priority:    NoticePriority.IMPORTANT,
            isPublished: true,
            publishedAt: new Date(),
            createdById: recordedById,
          },
        });
      } catch { /* notice failure must not block the collection */ }
    }

    return {
      created:  result.count,
      skipped:  members.length - result.count,
      amountDue: input.amountDue,
      eligible: members.length,
      title,
    };
  },

  // ────────────────────────────────── List ───────────────────────────────────

  async list(query: Record<string, unknown>) {
    const { skip, take, page, limit } = getPagination(query);
    const where: Prisma.ContributionWhereInput = {};

    if (query.year)     where.periodYear  = Number(query.year);
    if (query.month)    where.periodMonth = Number(query.month);
    if (query.status)   where.status      = query.status as ContributionStatus;
    if (query.type)     where.type        = query.type as ContributionType;
    if (query.title)    where.title       = String(query.title);
    if (query.memberId) where.memberId    = String(query.memberId);
    if (query.unpaid === 'true') {
      where.status = { in: [ContributionStatus.PENDING, ContributionStatus.PARTIAL] };
    }
    if (query.unpaid === 'false') {
      where.status = ContributionStatus.PAID;
    }

    const [items, total] = await Promise.all([
      prisma.contribution.findMany({
        where,
        skip,
        take,
        orderBy: [{ periodYear: 'desc' }, { periodMonth: 'desc' }, { createdAt: 'desc' }],
        include: { member: MEMBER_CARD },
      }),
      prisma.contribution.count({ where }),
    ]);

    return { items, meta: buildMeta(total, page, limit) };
  },

  // ───────────────────── Special collections (grouped report) ────────────────

  /**
   * All SPECIAL contributions grouped by collection (title + period), each with
   * progress totals and the full member entry list. Optionally filtered to a
   * year/month.
   */
  async specialCollections(year?: number, month?: number) {
    const where: Prisma.ContributionWhereInput = { type: ContributionType.SPECIAL };
    if (year)  where.periodYear  = year;
    if (month) where.periodMonth = month;

    const rows = await prisma.contribution.findMany({
      where,
      orderBy: [{ periodYear: 'desc' }, { periodMonth: 'desc' }, { title: 'asc' }, { createdAt: 'asc' }],
      include: { member: MEMBER_CARD },
    });

    type Group = {
      key: string;
      title: string;
      periodYear: number;
      periodMonth: number;
      label: string;
      perHead: number;
      memberCount: number;
      totalDue: number;
      totalCollected: number;
      totalOutstanding: number;
      byStatus: { PAID: number; PARTIAL: number; PENDING: number; WAIVED: number };
      entries: unknown[];
    };

    const map = new Map<string, Group>();

    for (const r of rows) {
      const key = `${r.periodYear}-${r.periodMonth}-${r.title}`;
      let g = map.get(key);
      if (!g) {
        g = {
          key,
          title:       r.title,
          periodYear:  r.periodYear,
          periodMonth: r.periodMonth,
          label:       `${MONTH_NAMES[r.periodMonth - 1]} ${r.periodYear}`,
          perHead:     Number(r.amountDue),
          memberCount: 0,
          totalDue:    0,
          totalCollected: 0,
          totalOutstanding: 0,
          byStatus:    { PAID: 0, PARTIAL: 0, PENDING: 0, WAIVED: 0 },
          entries:     [],
        };
        map.set(key, g);
      }
      const due  = Number(r.amountDue);
      const paid = Number(r.amountPaid);
      g.memberCount++;
      g.totalDue += due;
      g.totalCollected += paid;
      g.totalOutstanding += Math.max(0, due - paid);
      g.byStatus[r.status]++;
      g.entries.push({
        id:            r.id,
        periodYear:    r.periodYear,
        periodMonth:   r.periodMonth,
        type:          r.type,
        title:         r.title,
        amountDue:     due,
        amountPaid:    paid,
        status:        r.status,
        paidAt:        r.paidAt,
        paymentMethod: r.paymentMethod,
        referenceNo:   r.referenceNo,
        note:          r.note,
        member:        r.member,
      });
    }

    const collections = Array.from(map.values()).map((g) => ({
      ...g,
      collectionRate: g.totalDue > 0
        ? Math.round((g.totalCollected / g.totalDue) * 10_000) / 100
        : 0,
    }));

    const summary = collections.reduce(
      (acc, c) => ({
        collections:      acc.collections + 1,
        totalDue:         acc.totalDue + c.totalDue,
        totalCollected:   acc.totalCollected + c.totalCollected,
        totalOutstanding: acc.totalOutstanding + c.totalOutstanding,
      }),
      { collections: 0, totalDue: 0, totalCollected: 0, totalOutstanding: 0 },
    );

    return { collections, summary };
  },

  // ─────────────────────────────── Get by ID ────────────────────────────────

  async getById(id: string) {
    const c = await prisma.contribution.findUnique({
      where:   { id },
      include: { member: MEMBER_CARD },
    });
    if (!c) throw AppError.notFound('Contribution not found');
    return c;
  },

  // ───────────────────────────── Record payment ─────────────────────────────

  /**
   * Accumulate a payment against an outstanding contribution.
   * amountPaid grows on each call; status is auto-derived.
   * Overpayments are capped at amountDue (surplus noted in activity log).
   * Works for both MONTHLY and SPECIAL rows (type-agnostic).
   */
  async pay(id: string, input: PayInput, userId: string) {
    const current = await this.getById(id);

    if (current.status === ContributionStatus.WAIVED) {
      throw AppError.conflict('This contribution has been waived — no payment needed');
    }
    if (current.status === ContributionStatus.PAID) {
      throw AppError.conflict('This contribution is already fully paid');
    }

    const due       = Number(current.amountDue);
    const prevPaid  = Number(current.amountPaid);
    const rawTotal  = prevPaid + input.amount;
    const newPaid   = Math.min(rawTotal, due);   // cap at due
    const surplus   = rawTotal - newPaid;         // > 0 if overpaid
    const status    = deriveStatus(newPaid, due);

    const updated = await prisma.contribution.update({
      where: { id },
      data: {
        amountPaid:    newPaid,
        status,
        paidAt:        input.paidAt ?? new Date(),
        paymentMethod: input.paymentMethod,
        referenceNo:   input.referenceNo,
        note:          input.note,
        recordedById:  userId,
      },
      include: { member: MEMBER_CARD },
    });

    await logActivity({
      userId,
      action:   ActivityAction.UPDATE,
      entity:   'Contribution',
      entityId: id,
      changes: {
        event:        'payment',
        amount:       input.amount,
        newAmountPaid: newPaid,
        status,
        ...(surplus > 0 ? { surplus, note: 'Payment capped at amount due' } : {}),
      },
    });

    return { ...updated, surplus };
  },

  // ──────────────────────────── Admin edit ──────────────────────────────────

  /**
   * Direct edit of a contribution row. Re-derives status from the final
   * amountDue / amountPaid values.
   * Waived contributions cannot be edited — waive is final.
   */
  async update(id: string, input: UpdateContributionInput) {
    const current = await this.getById(id);

    if (current.status === ContributionStatus.WAIVED) {
      throw AppError.conflict(
        'Waived contributions cannot be edited. Restore it first by creating a new record.',
      );
    }

    const newDue  = input.amountDue  !== undefined ? input.amountDue  : Number(current.amountDue);
    const newPaid = input.amountPaid !== undefined ? input.amountPaid : Number(current.amountPaid);
    const status  = deriveStatus(Math.min(newPaid, newDue), newDue);

    // A title only makes sense on SPECIAL rows — ignore it for MONTHLY.
    const allowTitle = current.type === ContributionType.SPECIAL && input.title !== undefined;

    const updated = await prisma.contribution.update({
      where: { id },
      data: {
        ...(input.amountDue    !== undefined ? { amountDue:    input.amountDue    } : {}),
        ...(input.amountPaid   !== undefined ? { amountPaid:   input.amountPaid   } : {}),
        ...(allowTitle                       ? { title:        (input.title ?? '').trim() } : {}),
        ...(input.paymentMethod             ? { paymentMethod: input.paymentMethod } : {}),
        ...(input.referenceNo  !== undefined ? { referenceNo:  input.referenceNo  } : {}),
        ...(input.note         !== undefined ? { note:         input.note         } : {}),
        ...(input.paidAt       !== undefined ? { paidAt:       input.paidAt       } : {}),
        status,
      },
      include: { member: MEMBER_CARD },
    });

    await logActivity({
      action: ActivityAction.UPDATE, entity: 'Contribution', entityId: id,
      changes: { ...input, status },
    });

    return updated;
  },

  // ──────────────────────────────── Waive ──────────────────────────────────

  /**
   * Mark a contribution as WAIVED (Foundation policy exception).
   * Can only waive PENDING or PARTIAL contributions.
   * Separation of duties: enforced in route (ACCOUNTANT/SUPER_ADMIN only).
   */
  async waive(id: string, reason: string | undefined, userId: string) {
    const current = await this.getById(id);

    if (current.status === ContributionStatus.PAID) {
      throw AppError.conflict('Cannot waive a fully-paid contribution');
    }
    if (current.status === ContributionStatus.WAIVED) {
      throw AppError.conflict('This contribution is already waived');
    }

    const updated = await prisma.contribution.update({
      where: { id },
      data: {
        status:       ContributionStatus.WAIVED,
        note:         reason ? `[WAIVED] ${reason}` : '[WAIVED]',
        recordedById: userId,
      },
      include: { member: MEMBER_CARD },
    });

    await logActivity({
      userId,
      action:   ActivityAction.UPDATE,
      entity:   'Contribution',
      entityId: id,
      changes:  { event: 'waived', reason },
    });

    return updated;
  },

  // ──────────────────────────────── Delete ──────────────────────────────────

  /**
   * Hard-delete a contribution record.
   * Guard: cannot delete a PAID contribution (financial record integrity).
   * SUPER_ADMIN only (enforced in route).
   */
  async remove(id: string, userId: string) {
    const current = await this.getById(id);

    if (current.status === ContributionStatus.PAID) {
      throw AppError.conflict(
        'Paid contributions cannot be deleted — waive or adjust instead.',
      );
    }

    await prisma.contribution.delete({ where: { id } });

    await logActivity({
      userId,
      action:   ActivityAction.DELETE,
      entity:   'Contribution',
      entityId: id,
      changes: {
        period: `${current.periodYear}-${current.periodMonth}`,
        member: (current.member as { fullName?: string })?.fullName,
        type:   current.type,
        title:  current.title,
      },
    });
  },

  // ──────────────────────── Monthly report ──────────────────────────────────

  /**
   * Comprehensive report for one calendar month (MONTHLY contributions only).
   *
   * For each active member who should have a contribution in the period:
   *   • Shows their contribution record if it exists
   *   • Shows null (not generated) if no record was created yet
   *   • Computes per-row outstanding balance
   *
   * Summary section aggregates totals, collection rate, status breakdown.
   */
  async monthlyReport(year: number, month: number) {
    const periodEnd = lastDayOfMonth(year, month);

    const [members, contributions] = await Promise.all([
      // All active members who joined on or before this month
      prisma.memberProfile.findMany({
        where: {
          status:    'ACTIVE',
          deletedAt: null,
          joinDate:  { lte: periodEnd },
        },
        orderBy: { membershipNo: 'asc' },
        select: {
          id:           true,
          membershipNo: true,
          fullName:     true,
          phone:        true,
          email:        true,
          joinDate:     true,
        },
      }),
      // MONTHLY contribution records for this period (special collections excluded)
      prisma.contribution.findMany({
        where: { periodYear: year, periodMonth: month, type: ContributionType.MONTHLY },
        select: {
          id:            true,
          memberId:      true,
          amountDue:     true,
          amountPaid:    true,
          status:        true,
          paidAt:        true,
          paymentMethod: true,
          referenceNo:   true,
          note:          true,
          createdAt:     true,
        },
      }),
    ]);

    const rate = rateAt(await getRateSchedule(), year, month);

    // O(1) lookup: memberId → contribution
    const contribMap = new Map(contributions.map((c) => [c.memberId, c]));

    // Build per-member entries
    const entries = members.map((m) => {
      const contribution = contribMap.get(m.id) ?? null;
      const amountDue    = contribution ? Number(contribution.amountDue) : rate;
      const amountPaid   = contribution ? Number(contribution.amountPaid) : 0;
      return {
        member:       m,
        contribution: contribution
          ? { ...contribution, amountDue, amountPaid }
          : null,
        outstanding: Math.max(0, amountDue - amountPaid),
      };
    });

    // ── Summary ──────────────────────────────────────────────────────────────
    const byStatus = { PAID: 0, PARTIAL: 0, PENDING: 0, WAIVED: 0, NOT_GENERATED: 0 };
    let totalCollected = 0;

    for (const e of entries) {
      totalCollected += e.contribution ? Number(e.contribution.amountPaid) : 0;
      if (!e.contribution)                             byStatus.NOT_GENERATED++;
      else if (e.contribution.status === 'PAID')       byStatus.PAID++;
      else if (e.contribution.status === 'PARTIAL')    byStatus.PARTIAL++;
      else if (e.contribution.status === 'PENDING')    byStatus.PENDING++;
      else if (e.contribution.status === 'WAIVED')     byStatus.WAIVED++;
    }

    const totalDue        = members.length * rate;
    const totalOutstanding = totalDue - totalCollected;
    const collectionRate  = totalDue > 0
      ? Math.round((totalCollected / totalDue) * 10_000) / 100
      : 0;

    return {
      period: {
        year,
        month,
        monthName: MONTH_NAMES[month - 1],
        label:     `${MONTH_NAMES[month - 1]} ${year}`,
      },
      ratePerMember: rate,
      summary: {
        totalMembers:   members.length,
        ...byStatus,
        totalDue,
        totalCollected,
        totalOutstanding,
        collectionRate, // percentage, e.g. 87.50
      },
      entries,
    };
  },

  // ──────────────────────────── Due summary ─────────────────────────────────

  /**
   * Cumulative due calculation for every active member up to a target month.
   * MONTHLY contributions only — special collections are tracked separately.
   *
   * For each member:
   *   Expected = monthsElapsed(joinDate, toYear, toMonth) × 5 000
   *   Outstanding = Expected − totalPaid (floored at 0)
   *
   * Optionally filter by derived status: OVERDUE | PARTIAL | CLEAR
   */
  async dueSummary(
    upToYear?: number,
    upToMonth?: number,
    filterStatus?: 'OVERDUE' | 'PARTIAL' | 'CLEAR',
  ) {
    const now    = new Date();
    const toYear  = upToYear  ?? now.getFullYear();
    const toMonth = upToMonth ?? (now.getMonth() + 1);

    const [members, paymentAgg] = await Promise.all([
      prisma.memberProfile.findMany({
        where:   { status: 'ACTIVE', deletedAt: null },
        orderBy: { membershipNo: 'asc' },
        select: {
          id:           true,
          membershipNo: true,
          fullName:     true,
          phone:        true,
          joinDate:     true,
          status:       true,
        },
      }),
      // Per-member: total paid and latest paidAt (MONTHLY only)
      prisma.contribution.groupBy({
        by:   ['memberId'],
        where: { type: ContributionType.MONTHLY },
        _sum: { amountPaid: true },
        _max: { paidAt: true },
      }),
    ]);

    const payMap = new Map(
      paymentAgg.map((p) => [
        p.memberId,
        {
          totalPaid:       Number(p._sum.amountPaid ?? 0),
          lastPaymentDate: p._max.paidAt ?? null,
        },
      ]),
    );

    const schedule = await getRateSchedule();

    const memberRows = members.map((m) => {
      const elapsed       = monthsElapsed(m.joinDate, toYear, toMonth);
      const expectedTotal = expectedUpTo(schedule, m.joinDate, toYear, toMonth);
      const { totalPaid = 0, lastPaymentDate = null } = payMap.get(m.id) ?? {};
      const outstanding   = Math.max(0, expectedTotal - totalPaid);

      const dueStatus: 'OVERDUE' | 'PARTIAL' | 'CLEAR' =
        outstanding === 0          ? 'CLEAR'   :
        totalPaid    > 0           ? 'PARTIAL'  :
                                     'OVERDUE';

      return {
        member: m,
        monthsElapsed:   elapsed,
        expectedTotal,
        totalPaid,
        outstanding,
        lastPaymentDate,
        status:          dueStatus,
      };
    });

    // Optional status filter
    const filtered = filterStatus
      ? memberRows.filter((r) => r.status === filterStatus)
      : memberRows;

    // Totals
    const totals = filtered.reduce(
      (acc, r) => ({
        expectedTotal: acc.expectedTotal + r.expectedTotal,
        totalPaid:     acc.totalPaid     + r.totalPaid,
        outstanding:   acc.outstanding   + r.outstanding,
      }),
      { expectedTotal: 0, totalPaid: 0, outstanding: 0 },
    );

    return {
      asOf: {
        year: toYear,
        month: toMonth,
        monthName: MONTH_NAMES[toMonth - 1],
        label: `${MONTH_NAMES[toMonth - 1]} ${toYear}`,
      },
      ratePerMonth: rateAt(schedule, toYear, toMonth),
      filter:       filterStatus ?? 'ALL',
      members:      filtered,
      totals: {
        ...totals,
        collectionRate: totals.expectedTotal > 0
          ? Math.round((totals.totalPaid / totals.expectedTotal) * 10_000) / 100
          : 0,
      },
    };
  },

  // ─────────────────────── Individual member due ────────────────────────────

  /**
   * Full due breakdown for a single member (MONTHLY), plus any outstanding
   * SPECIAL collections listed separately.
   */
  async memberDue(memberId: string, upToYear?: number, upToMonth?: number) {
    const now    = new Date();
    const toYear  = upToYear  ?? now.getFullYear();
    const toMonth = upToMonth ?? (now.getMonth() + 1);

    const member = await prisma.memberProfile.findFirst({
      where:  { id: memberId, deletedAt: null },
      select: { id: true, membershipNo: true, fullName: true, phone: true, joinDate: true, status: true },
    });
    if (!member) throw AppError.notFound('Member not found');

    const [payAgg, unpaidContributions, specialRows, specialPaidAgg, schedule] = await Promise.all([
      prisma.contribution.aggregate({
        where: { memberId, type: ContributionType.MONTHLY },
        _sum:  { amountDue: true, amountPaid: true },
        _count: { _all: true },
      }),
      prisma.contribution.findMany({
        where:   { memberId, type: ContributionType.MONTHLY, status: { in: ['PENDING', 'PARTIAL'] } },
        orderBy: [{ periodYear: 'asc' }, { periodMonth: 'asc' }],
        select: {
          id: true, periodYear: true, periodMonth: true,
          amountDue: true, amountPaid: true, status: true, paidAt: true,
        },
      }),
      // Outstanding special collections (shown separately from monthly dues)
      prisma.contribution.findMany({
        where:   { memberId, type: ContributionType.SPECIAL, status: { in: ['PENDING', 'PARTIAL'] } },
        orderBy: [{ periodYear: 'desc' }, { periodMonth: 'desc' }],
        select: {
          id: true, periodYear: true, periodMonth: true, title: true,
          amountDue: true, amountPaid: true, status: true, paidAt: true,
        },
      }),
      // Total SPECIAL collection actually paid by this member (বিশেষ চাঁদা)
      prisma.contribution.aggregate({
        where: { memberId, type: ContributionType.SPECIAL },
        _sum:  { amountPaid: true },
      }),
      getRateSchedule(),
    ]);

    const elapsed        = monthsElapsed(member.joinDate, toYear, toMonth);
    const expectedTotal  = expectedUpTo(schedule, member.joinDate, toYear, toMonth);
    const totalPaid      = Number(payAgg._sum.amountPaid ?? 0);
    const specialPaid    = Number(specialPaidAgg?._sum?.amountPaid ?? 0);
    const outstanding    = Math.max(0, expectedTotal - totalPaid);

    return {
      member,
      asOf: {
        year: toYear,
        month: toMonth,
        label: `${MONTH_NAMES[toMonth - 1]} ${toYear}`,
      },
      ratePerMonth:   rateAt(schedule, toYear, toMonth),
      monthsElapsed:  elapsed,
      expectedTotal,
      totalPaid,
      specialPaid,
      outstanding,
      contributionCount: payAgg._count._all,
      unpaidContributions: unpaidContributions.map((c) => ({
        ...c,
        amountDue:  Number(c.amountDue),
        amountPaid: Number(c.amountPaid),
        balance:    Number(c.amountDue) - Number(c.amountPaid),
        label:      `${MONTH_NAMES[Number(c.periodMonth) - 1]} ${c.periodYear}`,
      })),
      specialContributions: specialRows.map((c) => ({
        ...c,
        amountDue:  Number(c.amountDue),
        amountPaid: Number(c.amountPaid),
        balance:    Number(c.amountDue) - Number(c.amountPaid),
        label:      c.title || `${MONTH_NAMES[Number(c.periodMonth) - 1]} ${c.periodYear}`,
      })),
    };
  },

  // ───────────────────────────── Defaulters ─────────────────────────────────

  /**
   * Members with PENDING or PARTIAL MONTHLY contributions.
   * Optionally filtered to a specific year/month.
   */
  async defaulters(year?: number, month?: number) {
    const where: Prisma.ContributionWhereInput = {
      type:   ContributionType.MONTHLY,
      status: { in: [ContributionStatus.PENDING, ContributionStatus.PARTIAL] },
    };
    if (year)  where.periodYear  = year;
    if (month) where.periodMonth = month;

    const items = await prisma.contribution.findMany({
      where,
      orderBy: [{ periodYear: 'desc' }, { periodMonth: 'desc' }],
      include: {
        member: {
          select: { id: true, membershipNo: true, fullName: true, phone: true, email: true },
        },
      },
    });

    return items.map((c) => ({
      ...c,
      amountDue:   Number(c.amountDue),
      amountPaid:  Number(c.amountPaid),
      outstanding: Number(c.amountDue) - Number(c.amountPaid),
      periodLabel: `${MONTH_NAMES[c.periodMonth - 1]} ${c.periodYear}`,
    }));
  },

  /**
   * Member submits payment proof (bKash/Bank reference).
   *
   * IMPORTANT — a submitted payment is only a *claim* until an admin verifies it.
   * We therefore DO NOT credit `amountPaid` here. Doing so early would:
   *   (a) count unverified money as collected everywhere (dashboard, reports,
   *       monthly matrix, collection rate), and
   *   (b) make the review screen compute `amountDue − amountPaid = 0`,
   *       so the amount showed up as "BDT 0".
   *
   * Instead we only:
   *   • mark the row PARTIAL (so it appears in the Payment Requests queue), and
   *   • store the reference / method / note (with the claimed amount).
   * The real credit happens when the admin approves via pay().
   */
  async submitPayment(
    id: string,
    input: { amount: number; paymentMethod: string; referenceNo: string; note?: string },
    userId: string,
  ) {
    const contrib = await prisma.contribution.findUnique({ where: { id } });
    if (!contrib) throw AppError.notFound('Contribution not found');
    if (contrib.status === 'PAID') throw AppError.conflict('Already fully paid');
    if (contrib.status === 'WAIVED') throw AppError.conflict('This contribution has been waived');

    const outstanding = Number(contrib.amountDue) - Number(contrib.amountPaid);
    // The amount the member claims to have paid (capped at what is still owed).
    const amount = Math.min(input.amount, outstanding);

    const note = [
      `Member submitted payment: ${input.paymentMethod}`,
      `Reference: ${input.referenceNo}`,
      `Amount: ৳${amount}`,
      input.note ? input.note : '',
      '⏳ Pending admin verification',
    ].filter(Boolean).join(' | ');

    const updated = await prisma.contribution.update({
      where: { id },
      data: {
        // Do NOT touch amountPaid — that happens only on admin approval (pay()).
        status:        ContributionStatus.PARTIAL, // flag: submitted, awaiting review
        paymentMethod: input.paymentMethod as never,
        referenceNo:   input.referenceNo,
        note,
      },
    });

    // Notify admin via email
    try {
      const adminUsers = await prisma.user.findMany({
        where: { role: { name: { in: ['SUPER_ADMIN', 'ADMIN'] } }, isActive: true },
        select: { email: true },
        take: 5,
      });

      const member = await prisma.memberProfile.findUnique({
        where: { id: contrib.memberId },
        select: { fullName: true, membershipNo: true },
      });

      const { sendMail } = await import('../../utils/mailer');
      const loginUrl = process.env.APP_URL ?? 'https://al-maqam-foundation.vercel.app';

      for (const admin of adminUsers) {
        sendMail({
          to:      admin.email,
          subject: `আল মাকাম — Payment Review: ${member?.fullName}`,
          text:    `${member?.fullName} (${member?.membershipNo}) payment submit করেছে।\nAmount: ${amount}\nReference: ${input.referenceNo}\nVerify: ${loginUrl}/payment-requests`,
          html:    `<p><strong>${member?.fullName}</strong> (${member?.membershipNo}) payment submit করেছে।</p>
                    <p>Amount: <strong>৳${amount}</strong></p>
                    <p>Method: ${input.paymentMethod}</p>
                    <p>Reference: <strong>${input.referenceNo}</strong></p>
                    <a href="${loginUrl}/payment-requests" style="display:inline-block;padding:10px 20px;background:#1d4ed8;color:#fff;border-radius:8px;text-decoration:none;font-weight:600;margin-top:12px">Review Payment →</a>`,
        }).catch(() => {});
      }
    } catch { /* email failure should not block payment submission */ }

    return updated;
  },

  /**
   * Reject a member-submitted payment claim (reference not found / money never arrived).
   * Reverts the row to its pre-submission state: clears the claimed reference,
   * re-derives status from the (uncredited) amountPaid, and records the reason.
   * amountPaid is never touched, so any previously-verified money is preserved.
   */
  async rejectSubmission(id: string, reason: string | undefined, userId: string) {
    const current = await this.getById(id);

    const isSubmission = (current.note ?? '').includes('Member submitted payment');
    if (!isSubmission) {
      throw AppError.conflict('এই চাঁদায় যাচাইয়ের অপেক্ষায় কোনো সদস্য-পেমেন্ট নেই');
    }

    const paid   = Number(current.amountPaid);
    const due    = Number(current.amountDue);
    const status = deriveStatus(paid, due); // PENDING if nothing credited yet, else PARTIAL

    const updated = await prisma.contribution.update({
      where: { id },
      data: {
        status,
        referenceNo: null,
        note: reason ? `[প্রত্যাখ্যাত] ${reason}` : '[প্রত্যাখ্যাত] পেমেন্ট যাচাইয়ে ব্যর্থ',
        recordedById: userId,
      },
      include: { member: MEMBER_CARD },
    });

    await logActivity({
      userId,
      action:   ActivityAction.REJECT,
      entity:   'Contribution',
      entityId: id,
      changes:  { event: 'payment-rejected', reason },
    });

    // Best-effort: let the member know their claim was not accepted.
    try {
      const member = await prisma.memberProfile.findUnique({
        where: { id: current.memberId },
        select: { fullName: true, email: true },
      });
      if (member?.email) {
        const loginUrl = process.env.APP_URL ?? 'https://al-maqam-foundation.vercel.app';
        sendMail({
          to:      member.email,
          subject: 'আল মাকাম — পেমেন্ট যাচাই হয়নি',
          text:    `আপনার জমা দেওয়া পেমেন্টটি যাচাই করা যায়নি${reason ? ` (${reason})` : ''}। অনুগ্রহ করে সঠিক রেফারেন্স দিয়ে আবার চেষ্টা করুন: ${loginUrl}`,
          html:    `<p>আপনার জমা দেওয়া পেমেন্টটি যাচাই করা যায়নি${reason ? ` — <strong>${reason}</strong>` : ''}।</p><p>অনুগ্রহ করে সঠিক রেফারেন্স দিয়ে আবার চেষ্টা করুন।</p><a href="${loginUrl}/dashboard">ড্যাশবোর্ডে যান →</a>`,
        }).catch(() => {});
      }
    } catch { /* email failure must not block rejection */ }

    return updated;
  },
};
