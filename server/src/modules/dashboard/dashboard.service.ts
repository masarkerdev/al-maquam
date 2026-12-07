import {
  ContributionStatus,
  ExpenseStatus,
  MeetingStatus,
  NoticeAudience,
  Prisma,
} from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { getMonthlyRate } from '../contributions/contribution.service';
import { investmentService } from '../investments/investment.service';
import { shareProjectService } from '../share-projects/shareProject.service';

const num = (d: Prisma.Decimal | null | undefined): number => (d ? Number(d) : 0);

export const dashboardService = {
  async admin() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const periodWhere = { periodYear: year, periodMonth: month };

    const [
      activeMembers,
      monthCollection,
      pendingExpenses,
      monthDonations,
      allTimeIncome,
      allTimeExpenses,
      recentActivity,
    ] = await Promise.all([
      prisma.memberProfile.count({ where: { status: 'ACTIVE', deletedAt: null } }),
      prisma.contribution.aggregate({ _sum: { amountDue: true, amountPaid: true }, where: periodWhere }),
      prisma.expense.aggregate({ _sum: { amount: true }, _count: { _all: true }, where: { status: ExpenseStatus.PENDING } }),
      prisma.donation.aggregate({
        _sum: { amount: true },
        where: { donationDate: { gte: new Date(year, month - 1, 1), lt: new Date(year, month, 1) } },
      }),
      prisma.contribution.aggregate({ _sum: { amountPaid: true } }),
      prisma.expense.aggregate({ _sum: { amount: true }, where: { status: { in: [ExpenseStatus.APPROVED, ExpenseStatus.PAID] } } }),
      prisma.activityLog.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { email: true } } },
      }),
    ]);

    const donationsAllTime = await prisma.donation.aggregate({ _sum: { amount: true } });
    const totalIncome = num(allTimeIncome._sum.amountPaid) + num(donationsAllTime._sum.amount);

    return {
      activeMembers,
      currentMonth: {
        year,
        month,
        due: num(monthCollection._sum.amountDue),
        collected: num(monthCollection._sum.amountPaid),
        donations: num(monthDonations._sum.amount),
      },
      pendingExpenses: { count: pendingExpenses._count._all, amount: num(pendingExpenses._sum.amount) },
      netBalance: totalIncome - num(allTimeExpenses._sum.amount),
      recentActivity,
    };
  },

  /**
   * Member-by-month contribution matrix for a calendar year.
   *
   * Returns one row per (non-deleted) member with 12 monthly paid amounts,
   * plus per-month column totals and a grand total. Dynamic by year — pass
   * the requested year; new members appear automatically as new rows.
   */
  async monthlyMatrix(year: number) {
    const [members, contributions] = await Promise.all([
      // All current (non-deleted) members, ordered like the membership list
      prisma.memberProfile.findMany({
        where: { deletedAt: null },
        orderBy: { membershipNo: 'asc' },
        select: { id: true, membershipNo: true, fullName: true, status: true },
      }),
      // Every payment made within the requested year (any status, money in)
      prisma.contribution.findMany({
        where: { periodYear: year, amountPaid: { gt: 0 } },
        select: { memberId: true, periodMonth: true, amountPaid: true },
      }),
    ]);

    // member id → 12-slot array (Jan..Dec)
    const byMember = new Map<string, number[]>();
    for (const m of members) byMember.set(m.id, Array(12).fill(0));
    for (const c of contributions) {
      const arr = byMember.get(c.memberId);
      if (arr && c.periodMonth >= 1 && c.periodMonth <= 12) {
        arr[c.periodMonth - 1] += num(c.amountPaid);
      }
    }

    const rows = members.map((m, i) => {
      const months = byMember.get(m.id) ?? Array(12).fill(0);
      const total = months.reduce((s, v) => s + v, 0);
      return {
        serial: i + 1,
        id: m.id,
        membershipNo: m.membershipNo,
        fullName: m.fullName,
        status: m.status,
        months,
        total,
      };
    });

    // Column totals + grand total
    const monthlyTotals = Array(12).fill(0);
    for (const r of rows) {
      for (let i = 0; i < 12; i++) monthlyTotals[i] += r.months[i];
    }
    const grandTotal = monthlyTotals.reduce((s, v) => s + v, 0);

    return { year, rows, monthlyTotals, grandTotal };
  },

  async member(userId: string) {
    const profile = await prisma.memberProfile.findUnique({ where: { userId } });
    if (!profile) throw AppError.notFound('No member profile linked to this account');

    const now = new Date();
    const [dues, history, notices, meetings, contribAgg, donationAgg, expenseAgg, rate] = await Promise.all([
      prisma.contribution.findMany({
        where: { memberId: profile.id, status: { in: [ContributionStatus.PENDING, ContributionStatus.PARTIAL] } },
        orderBy: [{ periodYear: 'desc' }, { periodMonth: 'desc' }],
      }),
      prisma.contribution.findMany({
        where: { memberId: profile.id, status: ContributionStatus.PAID },
        take: 12,
        orderBy: [{ periodYear: 'desc' }, { periodMonth: 'desc' }],
      }),
      prisma.notice.findMany({
        where: {
          isPublished: true,
          audience: { in: [NoticeAudience.ALL, NoticeAudience.MEMBERS] },
          OR: [{ expiresAt: null }, { expiresAt: { gte: now } }],
        },
        take: 5,
        orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
      }),
      prisma.meeting.findMany({
        where: { status: MeetingStatus.SCHEDULED, scheduledAt: { gte: now } },
        take: 5,
        orderBy: { scheduledAt: 'asc' },
      }),
      // Foundation-wide totals (transparency view for members)
      prisma.contribution.aggregate({ _sum: { amountPaid: true } }),
      prisma.donation.aggregate({ _sum: { amount: true } }),
      prisma.expense.aggregate({ _sum: { amount: true }, where: { status: { in: [ExpenseStatus.APPROVED, ExpenseStatus.PAID] } } }),
      getMonthlyRate(),
    ]);

    const equity = await investmentService.memberEquity(profile.id);
    const shareProjects = await shareProjectService.memberProjects(profile.id);
    const shareSettlements = await shareProjectService.memberSettlements(profile.id);

    const outstanding = dues.reduce((sum, d) => sum + (num(d.amountDue) - num(d.amountPaid)), 0);

    const contributionIncome = num(contribAgg._sum.amountPaid);
    const donationIncome     = num(donationAgg._sum.amount);
    const totalIncome        = contributionIncome + donationIncome;
    const totalExpenses      = num(expenseAgg._sum.amount);

    return {
      profile: {
        id: profile.id,
        membershipNo: profile.membershipNo,
        fullName: profile.fullName,
        status: profile.status,
        monthlyContributionAmount: rate,
      },
      outstanding,
      dues,
      paymentHistory: history,
      notices,
      upcomingMeetings: meetings,
      foundation: {
        contributionIncome,
        donationIncome,
        totalIncome,
        totalExpenses,
        netBalance: totalIncome - totalExpenses,
      },
      equity,
      shareProjects,
      shareSettlements,
    };
  },
};
