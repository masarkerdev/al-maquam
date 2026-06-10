/**
 * Expense service
 * ─────────────────────────────────────────────────────────────────────────────
 * Workflow:  PENDING → APPROVED → PAID
 *                    ↘ REJECTED
 *
 * Separation of duties: the user who requested an expense cannot approve it.
 */

import {
  ActivityAction,
  ExpenseCategory,
  ExpenseStatus,
  Prisma,
} from '@prisma/client';
import { prisma }      from '../../config/prisma';
import { AppError }    from '../../utils/AppError';
import { getPagination, buildMeta } from '../../utils/pagination';
import { logActivity } from '../../utils/activityLog';
import type {
  CreateExpenseInput,
  UpdateExpenseInput,
  ListExpensesQuery,
} from './expense.schema';

// ── Category metadata ─────────────────────────────────────────────────────────

export interface CategoryMeta {
  key:         ExpenseCategory;
  label:       string;
  description: string;
  color:       string;   // hex — used by frontend charts
  icon:        string;   // lucide-react icon name
}

export const CATEGORY_META: Record<ExpenseCategory, CategoryMeta> = {
  [ExpenseCategory.UTILITIES]:   {
    key: ExpenseCategory.UTILITIES,
    label: 'Utilities',
    description: 'Electricity, water, internet, gas, and telephone bills',
    color: '#3B82F6', icon: 'zap',
  },
  [ExpenseCategory.SALARY]:      {
    key: ExpenseCategory.SALARY,
    label: 'Salary & Wages',
    description: 'Staff salaries, bonuses, and contractor payments',
    color: '#10B981', icon: 'users',
  },
  [ExpenseCategory.MAINTENANCE]: {
    key: ExpenseCategory.MAINTENANCE,
    label: 'Maintenance & Repair',
    description: 'Building upkeep, equipment servicing, and repairs',
    color: '#F59E0B', icon: 'wrench',
  },
  [ExpenseCategory.EVENTS]:      {
    key: ExpenseCategory.EVENTS,
    label: 'Events & Programs',
    description: 'Community gatherings, celebrations, and foundation programs',
    color: '#8B5CF6', icon: 'calendar-days',
  },
  [ExpenseCategory.CHARITY]:     {
    key: ExpenseCategory.CHARITY,
    label: 'Charity & Welfare',
    description: 'Donations, relief funds, and social welfare spending',
    color: '#EF4444', icon: 'heart',
  },
  [ExpenseCategory.SUPPLIES]:    {
    key: ExpenseCategory.SUPPLIES,
    label: 'Supplies & Materials',
    description: 'Office stationery, cleaning supplies, and consumables',
    color: '#F97316', icon: 'package',
  },
  [ExpenseCategory.RENT]:        {
    key: ExpenseCategory.RENT,
    label: 'Rent & Lease',
    description: 'Office rent, hall booking, and space rental charges',
    color: '#6366F1', icon: 'building-2',
  },
  [ExpenseCategory.OTHER]:       {
    key: ExpenseCategory.OTHER,
    label: 'Other',
    description: 'Miscellaneous expenses not covered by other categories',
    color: '#6B7280', icon: 'more-horizontal',
  },
};

// ── Constants ─────────────────────────────────────────────────────────────────

const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

// ── Reusable Prisma select ────────────────────────────────────────────────────

const WITH_USERS = {
  requestedBy: { select: { id: true, email: true } },
  approvedBy:  { select: { id: true, email: true } },
} as const;

// ── Pure helpers ──────────────────────────────────────────────────────────────

const num = (d: Prisma.Decimal | null | undefined): number => Number(d ?? 0);

/** Build the date-range filter for a given month. */
function monthRange(year: number, month: number) {
  return {
    gte: new Date(year, month - 1, 1),
    lte: new Date(year, month,     0, 23, 59, 59, 999),
  };
}

/** Build the date-range filter for a full year. */
function yearRange(year: number) {
  return {
    gte: new Date(year,      0, 1),
    lte: new Date(year,     11, 31, 23, 59, 59, 999),
  };
}

/** Sum and count an array of expense rows grouped by a string key. */
function aggregateBy<T extends { amount: Prisma.Decimal }>(
  rows: T[],
  keyFn: (row: T) => string,
): Map<string, { count: number; total: number }> {
  const map = new Map<string, { count: number; total: number }>();
  for (const row of rows) {
    const k    = keyFn(row);
    const curr = map.get(k) ?? { count: 0, total: 0 };
    map.set(k, { count: curr.count + 1, total: curr.total + num(row.amount) });
  }
  return map;
}

// ── Service ───────────────────────────────────────────────────────────────────

export const expenseService = {

  // ─────────────────────────── Category catalogue ───────────────────────────

  /** Full category list with UI metadata (label, description, color, icon). */
  categories(): CategoryMeta[] {
    return Object.values(CATEGORY_META);
  },

  /** Single category metadata by key. */
  categoryMeta(category: ExpenseCategory): CategoryMeta {
    return CATEGORY_META[category];
  },

  // ─────────────────────────────── Statistics ───────────────────────────────

  /**
   * Foundation-wide expense statistics:
   *   • totals by status
   *   • totals by category (sorted by spend)
   *   • this month vs. last month comparison
   *   • pending approval queue
   */
  async stats() {
    const now            = new Date();
    const thisMonthRange = monthRange(now.getFullYear(), now.getMonth() + 1);
    const lastMonth      = now.getMonth() === 0
      ? { year: now.getFullYear() - 1, month: 12 }
      : { year: now.getFullYear(),     month: now.getMonth() };
    const lastMonthRange = monthRange(lastMonth.year, lastMonth.month);

    const [byStatus, byCategory, thisMonth, lastMonth_, pendingCount] = await Promise.all([
      prisma.expense.groupBy({
        by:      ['status'],
        _count:  { _all: true },
        _sum:    { amount: true },
      }),
      prisma.expense.groupBy({
        by:      ['category'],
        _count:  { _all: true },
        _sum:    { amount: true },
        orderBy: { _sum: { amount: 'desc' } },
      }),
      prisma.expense.aggregate({
        where: { expenseDate: thisMonthRange },
        _sum:  { amount: true },
        _count: { _all: true },
      }),
      prisma.expense.aggregate({
        where: { expenseDate: lastMonthRange },
        _sum:  { amount: true },
        _count: { _all: true },
      }),
      prisma.expense.count({ where: { status: ExpenseStatus.PENDING } }),
    ]);

    const grandTotal = byStatus.reduce((s, r) => s + num(r._sum.amount), 0);

    return {
      grandTotal,
      pendingApproval: pendingCount,
      byStatus: byStatus.map((r) => ({
        status: r.status,
        count:  r._count._all,
        total:  num(r._sum.amount),
      })),
      byCategory: byCategory.map((r) => ({
        category:    r.category,
        label:       CATEGORY_META[r.category].label,
        color:       CATEGORY_META[r.category].color,
        icon:        CATEGORY_META[r.category].icon,
        count:       r._count._all,
        total:       num(r._sum.amount),
        percentage:  grandTotal > 0
          ? Math.round((num(r._sum.amount) / grandTotal) * 10_000) / 100
          : 0,
      })),
      thisMonth: {
        count: thisMonth._count._all,
        total: num(thisMonth._sum.amount),
      },
      lastMonth: {
        count: lastMonth_._count._all,
        total: num(lastMonth_._sum.amount),
      },
    };
  },

  // ──────────────────────────────── List ───────────────────────────────────

  async list(query: Partial<ListExpensesQuery>) {
    const { skip, take, page, limit } = getPagination(query as Record<string, unknown>);

    const where: Prisma.ExpenseWhereInput = {};

    if (query.status)        where.status   = query.status;
    if (query.category)      where.category = query.category;
    if (query.requestedById) where.requestedById = query.requestedById;

    if (query.from || query.to) {
      const range: { gte?: Date; lte?: Date } = {};
      if (query.from) range.gte = query.from;
      if (query.to)   range.lte = query.to;
      where.expenseDate = range;
    }

    if (query.minAmount !== undefined || query.maxAmount !== undefined) {
      const range: { gte?: number; lte?: number } = {};
      if (query.minAmount !== undefined) range.gte = query.minAmount;
      if (query.maxAmount !== undefined) range.lte = query.maxAmount;
      where.amount = range;
    }

    if (query.search) {
      where.OR = [
        { title:       { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const sortBy    = query.sortBy    ?? 'expenseDate';
    const sortOrder = query.sortOrder ?? 'desc';

    const [items, total] = await Promise.all([
      prisma.expense.findMany({
        where,
        skip,
        take,
        orderBy: { [sortBy]: sortOrder },
        include: WITH_USERS,
      }),
      prisma.expense.count({ where }),
    ]);

    return {
      items: items.map((e) => ({
        ...e,
        amount:      num(e.amount),
        categoryMeta: CATEGORY_META[e.category],
      })),
      meta: buildMeta(total, page, limit),
    };
  },

  // ─────────────────────────────── Get one ─────────────────────────────────

  async getById(id: string) {
    const e = await prisma.expense.findUnique({ where: { id }, include: WITH_USERS });
    if (!e) throw AppError.notFound('Expense not found');
    return { ...e, amount: num(e.amount), categoryMeta: CATEGORY_META[e.category] };
  },

  // ──────────────────────────────── Create ─────────────────────────────────

  /**
   * Creates a PENDING expense request.
   * The requesting user cannot approve their own expense (enforced on approve).
   */
  async create(input: CreateExpenseInput, requestedById: string) {
    const expense = await prisma.expense.create({
      data: {
        ...input,
        requestedById,
        status: ExpenseStatus.PENDING,
      },
      include: WITH_USERS,
    });

    await logActivity({
      userId:   requestedById,
      action:   ActivityAction.CREATE,
      entity:   'Expense',
      entityId: expense.id,
      changes:  { category: input.category, title: input.title, amount: input.amount },
    });

    return { ...expense, amount: num(expense.amount), categoryMeta: CATEGORY_META[expense.category] };
  },

  // ──────────────────────────────── Update ─────────────────────────────────

  /** Only PENDING expenses may be edited. */
  async update(id: string, input: UpdateExpenseInput, userId: string) {
    const current = await this.getById(id);

    if (current.status !== ExpenseStatus.PENDING) {
      throw AppError.conflict(
        `Cannot edit a ${current.status} expense — only PENDING expenses may be modified`,
      );
    }

    const updated = await prisma.expense.update({
      where:   { id },
      data:    input,
      include: WITH_USERS,
    });

    await logActivity({
      userId,
      action:   ActivityAction.UPDATE,
      entity:   'Expense',
      entityId: id,
      changes:  input,
    });

    return { ...updated, amount: num(updated.amount), categoryMeta: CATEGORY_META[updated.category] };
  },

  // ──────────────────────────────── Approve ────────────────────────────────

  /**
   * Approve a PENDING expense.
   * Separation of duties: requestedById ≠ approverId.
   */
  async approve(id: string, approverId: string) {
    const current = await this.getById(id);

    if (current.status !== ExpenseStatus.PENDING) {
      throw AppError.conflict(`Cannot approve a ${current.status} expense`);
    }
    if (current.requestedById === approverId) {
      throw AppError.forbidden('You cannot approve an expense that you requested');
    }

    const updated = await prisma.expense.update({
      where:   { id },
      data: {
        status:       ExpenseStatus.APPROVED,
        approvedById: approverId,
        approvedAt:   new Date(),
      },
      include: WITH_USERS,
    });

    await logActivity({
      userId:   approverId,
      action:   ActivityAction.APPROVE,
      entity:   'Expense',
      entityId: id,
      changes:  { previousStatus: ExpenseStatus.PENDING },
    });

    return { ...updated, amount: num(updated.amount), categoryMeta: CATEGORY_META[updated.category] };
  },

  // ──────────────────────────────── Reject ─────────────────────────────────

  async reject(id: string, approverId: string, reason?: string) {
    const current = await this.getById(id);

    if (current.status !== ExpenseStatus.PENDING) {
      throw AppError.conflict(`Cannot reject a ${current.status} expense`);
    }

    const updated = await prisma.expense.update({
      where:   { id },
      data: {
        status:       ExpenseStatus.REJECTED,
        approvedById: approverId,
        approvedAt:   new Date(),
      },
      include: WITH_USERS,
    });

    await logActivity({
      userId:   approverId,
      action:   ActivityAction.REJECT,
      entity:   'Expense',
      entityId: id,
      changes:  { reason },
    });

    return { ...updated, amount: num(updated.amount), categoryMeta: CATEGORY_META[updated.category] };
  },

  // ────────────────────────────── Mark paid ────────────────────────────────

  /**
   * Final step: move APPROVED → PAID after the payment has been disbursed.
   * Records the actual payment date.
   */
  async markPaid(id: string, userId: string, paidAt?: Date, note?: string) {
    const current = await this.getById(id);

    if (current.status !== ExpenseStatus.APPROVED) {
      throw AppError.conflict(
        `Only APPROVED expenses can be marked as paid (current: ${current.status})`,
      );
    }

    const updated = await prisma.expense.update({
      where:   { id },
      data: {
        status:     ExpenseStatus.PAID,
        approvedAt: paidAt ?? new Date(), // reuse approvedAt as paymentDate
      },
      include: WITH_USERS,
    });

    await logActivity({
      userId,
      action:   ActivityAction.UPDATE,
      entity:   'Expense',
      entityId: id,
      changes:  { event: 'marked_paid', paidAt: paidAt ?? new Date(), note },
    });

    return { ...updated, amount: num(updated.amount), categoryMeta: CATEGORY_META[updated.category] };
  },

  // ──────────────────────────────── Delete ─────────────────────────────────

  /**
   * Hard-delete an expense.
   * Blocked once the expense reaches PAID status (financial record integrity).
   */
  async remove(id: string, userId: string) {
    const current = await this.getById(id);

    if (current.status === ExpenseStatus.PAID) {
      throw AppError.conflict('Paid expenses cannot be deleted — they are permanent financial records');
    }

    await prisma.expense.delete({ where: { id } });

    await logActivity({
      userId,
      action:   ActivityAction.DELETE,
      entity:   'Expense',
      entityId: id,
      changes: {
        category: current.category,
        title:    current.title,
        amount:   current.amount,
        status:   current.status,
      },
    });
  },

  // ─────────────────────────── Monthly report ──────────────────────────────

  /**
   * Comprehensive expense report for one calendar month.
   *
   * Returns:
   *   • Period metadata
   *   • Status summary (PENDING / APPROVED / PAID / REJECTED counts + totals)
   *   • Per-category breakdown with percentage share
   *   • Ordered expense list with requester/approver names
   */
  async monthlyReport(year: number, month: number) {
    const range = monthRange(year, month);

    const expenses = await prisma.expense.findMany({
      where:   { expenseDate: range },
      orderBy: [{ category: 'asc' }, { expenseDate: 'asc' }],
      include: WITH_USERS,
    });

    // ── Status breakdown ─────────────────────────────────────────────────────
    const statusMap = aggregateBy(expenses, (e) => String(e.status));

    const byStatus = Object.values(ExpenseStatus).map((s) => ({
      status: s,
      count:  statusMap.get(String(s))?.count ?? 0,
      total:  statusMap.get(String(s))?.total ?? 0,
    }));

    // ── Approved + paid total (the "real" spend for the month) ───────────────
    const approvedTotal =
      (statusMap.get(String(ExpenseStatus.APPROVED))?.total ?? 0) +
      (statusMap.get(String(ExpenseStatus.PAID))?.total      ?? 0);
    const grandTotal    = expenses.reduce((s, e) => s + num(e.amount), 0);

    // ── Category breakdown ───────────────────────────────────────────────────
    const catMap = aggregateBy(expenses, (e) => String(e.category));

    const byCategory = Object.values(ExpenseCategory)
      .map((cat) => {
        const agg  = catMap.get(String(cat));
        const meta = CATEGORY_META[cat as ExpenseCategory];
        return {
          category:    cat,
          label:       meta.label,
          color:       meta.color,
          icon:        meta.icon,
          count:       agg?.count ?? 0,
          total:       agg?.total ?? 0,
          percentage:  grandTotal > 0 && agg
            ? Math.round((agg.total / grandTotal) * 10_000) / 100
            : 0,
        };
      })
      .filter((c) => c.count > 0)
      .sort((a, b) => b.total - a.total);

    return {
      period: {
        year,
        month,
        monthName: MONTH_NAMES[month - 1],
        label:     `${MONTH_NAMES[month - 1]} ${year}`,
      },
      summary: {
        totalExpenses:    expenses.length,
        grandTotal,
        approvedTotal,   // APPROVED + PAID combined
        pendingTotal:     statusMap.get(String(ExpenseStatus.PENDING))?.total  ?? 0,
        rejectedTotal:    statusMap.get(String(ExpenseStatus.REJECTED))?.total ?? 0,
        pendingCount:     statusMap.get(String(ExpenseStatus.PENDING))?.count  ?? 0,
      },
      byStatus,
      byCategory,
      expenses: expenses.map((e) => ({
        id:           e.id,
        category:     e.category,
        categoryMeta: CATEGORY_META[e.category],
        title:        e.title,
        description:  e.description,
        amount:       num(e.amount),
        status:       e.status,
        expenseDate:  e.expenseDate,
        receiptUrl:   e.receiptUrl,
        requestedBy:  e.requestedBy,
        approvedBy:   e.approvedBy,
        approvedAt:   e.approvedAt,
        createdAt:    e.createdAt,
      })),
    };
  },

  // ──────────────────────────── Yearly report ───────────────────────────────

  /**
   * Annual expense report with month-by-month and category breakdowns.
   *
   * approvedOnly = true  → totals include only APPROVED + PAID (actual spend)
   * approvedOnly = false → totals include all statuses
   *
   * Returns:
   *   • Year summary (total, average monthly, top category)
   *   • 12-month trend table
   *   • Category summary with monthly sub-totals
   *   • Top 10 individual expenses by amount
   */
  async yearlyReport(year: number, approvedOnly = true) {
    const range      = yearRange(year);
    const statusFilter: ExpenseStatus[] = approvedOnly
      ? [ExpenseStatus.APPROVED, ExpenseStatus.PAID]
      : (Object.values(ExpenseStatus) as ExpenseStatus[]);

    const expenses = await prisma.expense.findMany({
      where: {
        expenseDate: range,
        status: { in: statusFilter },
      },
      orderBy: { expenseDate: 'asc' },
      include: WITH_USERS,
    });

    const grandTotal = expenses.reduce((s, e) => s + num(e.amount), 0);

    // ── Month-by-month trend ─────────────────────────────────────────────────
    const monthlyMap = new Map<number, { count: number; total: number }>();
    for (let m = 1; m <= 12; m++) monthlyMap.set(m, { count: 0, total: 0 });

    for (const e of expenses) {
      const m    = e.expenseDate.getMonth() + 1;
      const curr = monthlyMap.get(m)!;
      monthlyMap.set(m, { count: curr.count + 1, total: curr.total + num(e.amount) });
    }

    const byMonth = Array.from(monthlyMap.entries()).map(([m, agg]) => ({
      month:     m,
      monthName: MONTH_NAMES[m - 1],
      count:     agg.count,
      total:     agg.total,
    }));

    // ── Category summary ─────────────────────────────────────────────────────
    // Category totals
    const catMap   = aggregateBy(expenses, (e) => String(e.category));

    // Category × month sub-totals
    const catMonthMap = new Map<string, Map<number, number>>();
    for (const e of expenses) {
      const cat = e.category;
      const m   = e.expenseDate.getMonth() + 1;
      if (!catMonthMap.has(String(cat))) catMonthMap.set(String(cat), new Map());
      const mMap = catMonthMap.get(String(cat))!;
      mMap.set(m, (mMap.get(m) ?? 0) + num(e.amount));
    }

    const byCategory = Object.values(ExpenseCategory)
      .map((cat) => {
        const agg     = catMap.get(String(cat));
        const meta    = CATEGORY_META[cat as ExpenseCategory];
        const mMap    = catMonthMap.get(String(cat)) ?? new Map<number, number>();
        const monthly: Record<number, number> = {};
        for (let m = 1; m <= 12; m++) monthly[m] = mMap.get(m) ?? 0;

        return {
          category:    cat,
          label:       meta.label,
          color:       meta.color,
          icon:        meta.icon,
          count:       agg?.count ?? 0,
          total:       agg?.total ?? 0,
          percentage:  grandTotal > 0 && agg
            ? Math.round((agg.total / grandTotal) * 10_000) / 100
            : 0,
          byMonth:     monthly,
        };
      })
      .filter((c) => c.count > 0)
      .sort((a, b) => b.total - a.total);

    // ── Top 10 individual expenses ───────────────────────────────────────────
    const topExpenses = [...expenses]
      .sort((a, b) => num(b.amount) - num(a.amount))
      .slice(0, 10)
      .map((e) => ({
        id:           e.id,
        category:     e.category,
        categoryMeta: CATEGORY_META[e.category],
        title:        e.title,
        amount:       num(e.amount),
        status:       e.status,
        expenseDate:  e.expenseDate,
        requestedBy:  e.requestedBy,
      }));

    // ── Highest spend month ──────────────────────────────────────────────────
    const peakMonth = byMonth.reduce(
      (best, m) => (m.total > best.total ? m : best),
      byMonth[0],
    );

    // ── Highest spend category ───────────────────────────────────────────────
    const topCategory = byCategory[0] ?? null;

    const activeMonths = byMonth.filter((m) => m.total > 0).length;

    return {
      year,
      approvedOnly,
      summary: {
        grandTotal,
        totalCount:   expenses.length,
        avgMonthly:   activeMonths > 0 ? Math.round(grandTotal / activeMonths) : 0,
        activeMonths,
        peakMonth:    peakMonth
          ? { month: peakMonth.month, monthName: peakMonth.monthName, total: peakMonth.total }
          : null,
        topCategory:  topCategory
          ? { category: topCategory.category, label: topCategory.label, total: topCategory.total }
          : null,
      },
      byMonth,
      byCategory,
      topExpenses,
    };
  },
};
