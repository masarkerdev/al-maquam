/**
 * Report service
 * ─────────────────────────────────────────────────────────────────────────────
 * Two sets of methods:
 *   1. Summary methods  — existing lightweight aggregates (used by dashboard)
 *   2. Detail methods   — full row-level data for each report page + Excel export
 */

import { ContributionStatus, ExpenseCategory, ExpenseStatus, Prisma } from '@prisma/client';
import { prisma }       from '../../config/prisma';
import { getRateSchedule, rateAt, expectedUpTo } from '../contributions/contribution.service';

const num = (d: Prisma.Decimal | null | undefined): number => (d ? Number(d) : 0);

const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

function dateRange(from?: Date, to?: Date) {
  const f: { gte?: Date; lte?: Date } = {};
  if (from) f.gte = from;
  if (to)   f.lte = to;
  return Object.keys(f).length ? f : undefined;
}

/** Months since a member joined to a target year/month (inclusive both ends). */
function monthsElapsed(joinDate: Date, toYear: number, toMonth: number): number {
  const jy = joinDate.getFullYear();
  const jm = joinDate.getMonth() + 1;
  return Math.max(0, (toYear - jy) * 12 + (toMonth - jm) + 1);
}

// ── 1. Summary methods (used by dashboard + basic report endpoints) ────────────

export const reportService = {

  async financialSummary(from?: Date, to?: Date) {
    const range = dateRange(from, to);
    const [contrib, donations, expenses] = await Promise.all([
      prisma.contribution.aggregate({
        _sum:  { amountPaid: true },
        where: range ? { paidAt: range } : { paidAt: { not: null } },
      }),
      prisma.donation.aggregate({
        _sum:  { amount: true },
        where: range ? { donationDate: range } : {},
      }),
      prisma.expense.aggregate({
        _sum:  { amount: true },
        where: {
          status: { in: [ExpenseStatus.APPROVED, ExpenseStatus.PAID] },
          ...(range ? { expenseDate: range } : {}),
        },
      }),
    ]);
    const ci = num(contrib._sum.amountPaid);
    const di = num(donations._sum.amount);
    const ti = ci + di;
    const te = num(expenses._sum.amount);
    return { contributionIncome: ci, donationIncome: di, totalIncome: ti, totalExpenses: te, netBalance: ti - te };
  },

  async contributions(year?: number, month?: number) {
    const where: Prisma.ContributionWhereInput = {};
    if (year)  where.periodYear  = year;
    if (month) where.periodMonth = month;
    const [agg, byStatus] = await Promise.all([
      prisma.contribution.aggregate({ _sum: { amountDue: true, amountPaid: true }, where }),
      prisma.contribution.groupBy({ by: ['status'], where, _count: { _all: true }, _sum: { amountPaid: true } }),
    ]);
    const due = num(agg._sum.amountDue), paid = num(agg._sum.amountPaid);
    return {
      totalDue: due, totalPaid: paid, outstanding: due - paid,
      collectionRate: due > 0 ? Math.round((paid / due) * 10000) / 100 : 0,
      byStatus: byStatus.map(s => ({ status: s.status, count: s._count._all, paid: num(s._sum.amountPaid) })),
    };
  },

  async donations(from?: Date, to?: Date) {
    const range = dateRange(from, to);
    const where = range ? { donationDate: range } : {};
    const [agg, byType] = await Promise.all([
      prisma.donation.aggregate({ _sum: { amount: true }, _count: { _all: true }, where }),
      prisma.donation.groupBy({ by: ['donationType'], where, _sum: { amount: true }, _count: { _all: true } }),
    ]);
    return {
      total: num(agg._sum.amount), count: agg._count._all,
      byType: byType.map(t => ({ type: t.donationType, total: num(t._sum.amount), count: t._count._all })),
    };
  },

  async expenses(from?: Date, to?: Date) {
    const range = dateRange(from, to);
    const where = range ? { expenseDate: range } : {};
    const [byCategory, byStatus] = await Promise.all([
      prisma.expense.groupBy({ by: ['category'], where, _sum: { amount: true }, _count: { _all: true } }),
      prisma.expense.groupBy({ by: ['status'],   where, _sum: { amount: true }, _count: { _all: true } }),
    ]);
    return {
      byCategory: byCategory.map(c => ({ category: c.category, total: num(c._sum.amount), count: c._count._all })),
      byStatus:   byStatus.map(s   => ({ status:   s.status,   total: num(s._sum.amount), count: s._count._all })),
    };
  },

  async defaulters() {
    return prisma.contribution.findMany({
      where:   { status: { in: [ContributionStatus.PENDING, ContributionStatus.PARTIAL] } },
      orderBy: [{ periodYear: 'desc' }, { periodMonth: 'desc' }],
      include: { member: { select: { membershipNo: true, fullName: true, phone: true } } },
    });
  },

  // ── 2. Detail report methods ───────────────────────────────────────────────

  /**
   * Member-wise report: every active member + their all-time contribution stats.
   * Expected = monthsElapsed × 5 000 BDT.
   */
  async memberWiseReport(filters: { status?: string; q?: string } = {}) {
    const where: Prisma.MemberProfileWhereInput = { deletedAt: null };
    if (filters.status) where.status = filters.status as never;
    if (filters.q) {
      const q = filters.q;
      where.OR = [
        { fullName:     { contains: q, mode: 'insensitive' } },
        { membershipNo: { contains: q, mode: 'insensitive' } },
        { phone:        { contains: q } },
      ];
    }

    const members = await prisma.memberProfile.findMany({
      where,
      orderBy: { membershipNo: 'asc' },
      select: {
        id: true, membershipNo: true, fullName: true, phone: true,
        email: true, joinDate: true, status: true,
        monthlyContributionAmount: true,
      },
    });

    // Aggregate contributions per member in one query
    const aggs = await prisma.contribution.groupBy({
      by:    ['memberId', 'status'],
      where: { memberId: { in: members.map(m => m.id) } },
      _sum:  { amountDue: true, amountPaid: true },
      _count: { _all: true },
    });

    // Build map: memberId → { totalDue, totalPaid, paidCount, pendingCount, partialCount }
    type AggRow = { totalDue: number; totalPaid: number; paidCount: number; pendingCount: number; partialCount: number };
    const aggMap = new Map<string, AggRow>();
    for (const a of aggs) {
      const prev = aggMap.get(a.memberId) ?? { totalDue: 0, totalPaid: 0, paidCount: 0, pendingCount: 0, partialCount: 0 };
      prev.totalDue  += num(a._sum.amountDue);
      prev.totalPaid += num(a._sum.amountPaid);
      if (a.status === ContributionStatus.PAID)    prev.paidCount++;
      if (a.status === ContributionStatus.PENDING) prev.pendingCount++;
      if (a.status === ContributionStatus.PARTIAL) prev.partialCount++;
      aggMap.set(a.memberId, prev);
    }

    const now = new Date();
    const schedule = await getRateSchedule();
    const rows = members.map(m => {
      const a      = aggMap.get(m.id) ?? { totalDue: 0, totalPaid: 0, paidCount: 0, pendingCount: 0, partialCount: 0 };
      const months = monthsElapsed(m.joinDate, now.getFullYear(), now.getMonth() + 1);
      const expected = expectedUpTo(schedule, m.joinDate, now.getFullYear(), now.getMonth() + 1);
      const outstanding = Math.max(0, expected - a.totalPaid);
      return {
        membershipNo: m.membershipNo,
        fullName:     m.fullName,
        phone:        m.phone ?? '',
        email:        m.email ?? '',
        joinDate:     m.joinDate.toISOString().split('T')[0],
        status:       m.status,
        monthsElapsed: months,
        expectedTotal: expected,
        totalPaid:     a.totalPaid,
        outstanding,
        paidCount:     a.paidCount,
        pendingCount:  a.pendingCount + a.partialCount,
        collectionRate: expected > 0 ? Math.round((a.totalPaid / expected) * 100) : 0,
      };
    });

    const totals = rows.reduce((acc, r) => ({
      expectedTotal: acc.expectedTotal + r.expectedTotal,
      totalPaid:     acc.totalPaid + r.totalPaid,
      outstanding:   acc.outstanding + r.outstanding,
    }), { expectedTotal: 0, totalPaid: 0, outstanding: 0 });

    return { rows, totals, generatedAt: new Date() };
  },

  /**
   * Monthly report: all active members and their contribution status for one period.
   */
  async monthlyReport(year: number, month: number) {
    const periodEnd = new Date(year, month, 0);

    const [members, contributions] = await Promise.all([
      prisma.memberProfile.findMany({
        where: { status: 'ACTIVE', deletedAt: null, joinDate: { lte: periodEnd } },
        orderBy: { membershipNo: 'asc' },
        select: { id: true, membershipNo: true, fullName: true, phone: true, email: true },
      }),
      prisma.contribution.findMany({
        where: { periodYear: year, periodMonth: month },
        select: {
          memberId: true, amountDue: true, amountPaid: true,
          status: true, paidAt: true, paymentMethod: true, referenceNo: true,
        },
      }),
    ]);

    const cMap = new Map(contributions.map(c => [c.memberId, c]));
    const rate = rateAt(await getRateSchedule(), year, month);

    const rows = members.map(m => {
      const c = cMap.get(m.id);
      return {
        membershipNo: m.membershipNo,
        fullName:     m.fullName,
        phone:        m.phone ?? '',
        amountDue:    c ? num(c.amountDue)  : rate,
        amountPaid:   c ? num(c.amountPaid) : 0,
        outstanding:  c ? Math.max(0, num(c.amountDue) - num(c.amountPaid)) : rate,
        status:       c ? c.status : 'NOT_GENERATED',
        paidAt:       c?.paidAt ? c.paidAt.toISOString().split('T')[0] : '',
        paymentMethod: c?.paymentMethod ?? '',
        referenceNo:   c?.referenceNo   ?? '',
      };
    });

    const totalDue = rows.reduce((s, r) => s + r.amountDue, 0);
    const totalPaid = rows.reduce((s, r) => s + r.amountPaid, 0);
    const summary = {
      period: `${MONTH_NAMES[month - 1]} ${year}`,
      totalMembers: members.length,
      totalDue,
      totalPaid,
      outstanding: totalDue - totalPaid,
      collectionRate: totalDue > 0 ? Math.round((totalPaid / totalDue) * 100) : 0,
      paid:         rows.filter(r => r.status === 'PAID').length,
      partial:      rows.filter(r => r.status === 'PARTIAL').length,
      pending:      rows.filter(r => r.status === 'PENDING').length,
      notGenerated: rows.filter(r => r.status === 'NOT_GENERATED').length,
    };

    return { rows, summary, generatedAt: new Date() };
  },

  /**
   * Yearly report: month-by-month totals + member-level summary for one year.
   */
  async yearlyReport(year: number) {
    const from = new Date(year, 0, 1);
    const to   = new Date(year, 11, 31, 23, 59, 59);

    const [contributions, members] = await Promise.all([
      prisma.contribution.findMany({
        where:   { periodYear: year },
        orderBy: [{ periodMonth: 'asc' }],
        include: { member: { select: { membershipNo: true, fullName: true } } },
      }),
      prisma.memberProfile.findMany({
        where:   { status: 'ACTIVE', deletedAt: null },
        orderBy: { membershipNo: 'asc' },
        select:  { id: true, membershipNo: true, fullName: true },
      }),
    ]);

    // Monthly summary
    const monthlyMap = new Map<number, { due: number; paid: number; count: number }>();
    for (let m = 1; m <= 12; m++) monthlyMap.set(m, { due: 0, paid: 0, count: 0 });
    for (const c of contributions) {
      const curr = monthlyMap.get(c.periodMonth)!;
      curr.due  += num(c.amountDue);
      curr.paid += num(c.amountPaid);
      curr.count++;
    }

    const monthlyRows = Array.from(monthlyMap.entries()).map(([m, agg]) => ({
      month:     m,
      monthName: MONTH_NAMES[m - 1],
      due:       agg.due,
      paid:      agg.paid,
      outstanding: agg.due - agg.paid,
      count:     agg.count,
      collectionRate: agg.due > 0 ? Math.round((agg.paid / agg.due) * 100) : 0,
    }));

    // Per-member summary for the year
    const memberMap = new Map<string, { due: number; paid: number; paidMonths: number }>();
    for (const c of contributions) {
      const curr = memberMap.get(c.memberId) ?? { due: 0, paid: 0, paidMonths: 0 };
      curr.due  += num(c.amountDue);
      curr.paid += num(c.amountPaid);
      if (c.status === ContributionStatus.PAID) curr.paidMonths++;
      memberMap.set(c.memberId, curr);
    }

    const memberRows = members.map(m => {
      const agg = memberMap.get(m.id) ?? { due: 0, paid: 0, paidMonths: 0 };
      return {
        membershipNo: m.membershipNo,
        fullName:     m.fullName,
        totalDue:     agg.due,
        totalPaid:    agg.paid,
        outstanding:  agg.due - agg.paid,
        paidMonths:   agg.paidMonths,
        collectionRate: agg.due > 0 ? Math.round((agg.paid / agg.due) * 100) : 0,
      };
    });

    const grandDue  = monthlyRows.reduce((s, r) => s + r.due,  0);
    const grandPaid = monthlyRows.reduce((s, r) => s + r.paid, 0);

    return {
      year,
      monthlyRows,
      memberRows,
      summary: {
        totalDue:      grandDue,
        totalPaid:     grandPaid,
        outstanding:   grandDue - grandPaid,
        collectionRate: grandDue > 0 ? Math.round((grandPaid / grandDue) * 100) : 0,
        activeMembers: members.length,
      },
      generatedAt: new Date(),
    };
  },

  /**
   * Expense detail report: full expense listing with optional filters.
   */
  async expenseReport(from?: Date, to?: Date, category?: string, status?: string) {
    const where: Prisma.ExpenseWhereInput = {};
    if (from || to) {
      const range: { gte?: Date; lte?: Date } = {};
      if (from) range.gte = from;
      if (to)   range.lte = to;
      where.expenseDate = range;
    }
    if (category) where.category = category as ExpenseCategory;
    if (status)   where.status   = status   as ExpenseStatus;

    const expenses = await prisma.expense.findMany({
      where,
      orderBy: { expenseDate: 'desc' },
      include: {
        requestedBy: { select: { email: true } },
        approvedBy:  { select: { email: true } },
      },
    });

    const rows = expenses.map(e => ({
      id:           e.id.slice(0, 8),
      expenseDate:  e.expenseDate.toISOString().split('T')[0],
      category:     e.category,
      title:        e.title,
      description:  e.description ?? '',
      amount:       num(e.amount),
      status:       e.status,
      requestedBy:  e.requestedBy?.email?.split('@')[0] ?? '',
      approvedBy:   e.approvedBy?.email?.split('@')[0]  ?? '',
      approvedAt:   e.approvedAt ? e.approvedAt.toISOString().split('T')[0] : '',
    }));

    // Aggregates
    const byStatus: Record<string, { count: number; total: number }> = {};
    const byCat: Record<string, { count: number; total: number }> = {};
    for (const r of rows) {
      byStatus[r.status] = byStatus[r.status] ?? { count: 0, total: 0 };
      byStatus[r.status].count++;
      byStatus[r.status].total += r.amount;
      byCat[r.category] = byCat[r.category] ?? { count: 0, total: 0 };
      byCat[r.category].count++;
      byCat[r.category].total += r.amount;
    }

    const grandTotal = rows.reduce((s, r) => s + r.amount, 0);
    return { rows, byStatus, byCategory: byCat, grandTotal, generatedAt: new Date() };
  },

  /**
   * Due report: all members with outstanding balances, sorted by outstanding desc.
   */
  async dueReport(year?: number, month?: number) {
    const now     = new Date();
    const toYear  = year  ?? now.getFullYear();
    const toMonth = month ?? (now.getMonth() + 1);

    const [members, payAgg, unpaidContribs] = await Promise.all([
      prisma.memberProfile.findMany({
        where:   { status: 'ACTIVE', deletedAt: null },
        orderBy: { membershipNo: 'asc' },
        select:  { id: true, membershipNo: true, fullName: true, phone: true, email: true, joinDate: true },
      }),
      prisma.contribution.groupBy({
        by:   ['memberId'],
        _sum: { amountPaid: true },
        _max: { paidAt: true },
      }),
      prisma.contribution.findMany({
        where:   { status: { in: [ContributionStatus.PENDING, ContributionStatus.PARTIAL] } },
        ...(year ? { where: { periodYear: year } } : {}),
        select:  { memberId: true, periodYear: true, periodMonth: true, amountDue: true, amountPaid: true, status: true },
      }),
    ]);

    const payMap = new Map(payAgg.map(p => [p.memberId, {
      totalPaid:  num(p._sum.amountPaid),
      lastPaidAt: p._max.paidAt,
    }]));

    // Group unpaid contribs by member
    const unpaidMap = new Map<string, typeof unpaidContribs>();
    for (const c of unpaidContribs) {
      const prev = unpaidMap.get(c.memberId) ?? [];
      prev.push(c);
      unpaidMap.set(c.memberId, prev);
    }

    const schedule = await getRateSchedule();
    const rows = members
      .map(m => {
        const months    = monthsElapsed(m.joinDate, toYear, toMonth);
        const expected  = expectedUpTo(schedule, m.joinDate, toYear, toMonth);
        const totalPaid = payMap.get(m.id)?.totalPaid ?? 0;
        const outstanding = Math.max(0, expected - totalPaid);
        const lastPaid  = payMap.get(m.id)?.lastPaidAt;
        const unpaid    = unpaidMap.get(m.id) ?? [];

        return {
          membershipNo:  m.membershipNo,
          fullName:      m.fullName,
          phone:         m.phone ?? '',
          email:         m.email ?? '',
          joinDate:      m.joinDate.toISOString().split('T')[0],
          monthsElapsed: months,
          expectedTotal: expected,
          totalPaid,
          outstanding,
          lastPaidAt:    lastPaid ? lastPaid.toISOString().split('T')[0] : '',
          unpaidPeriods: unpaid.map(c =>
            `${MONTH_NAMES[c.periodMonth - 1]} ${c.periodYear}`
          ).join(', '),
          unpaidCount: unpaid.length,
          collectionRate: expected > 0 ? Math.round((totalPaid / expected) * 100) : 0,
        };
      })
      .filter(r => r.outstanding > 0)
      .sort((a, b) => b.outstanding - a.outstanding);

    const totals = rows.reduce((acc, r) => ({
      expectedTotal: acc.expectedTotal + r.expectedTotal,
      totalPaid:     acc.totalPaid + r.totalPaid,
      outstanding:   acc.outstanding + r.outstanding,
    }), { expectedTotal: 0, totalPaid: 0, outstanding: 0 });

    return {
      rows, totals,
      asOf: `${MONTH_NAMES[toMonth - 1]} ${toYear}`,
      generatedAt: new Date(),
    };
  },
};
