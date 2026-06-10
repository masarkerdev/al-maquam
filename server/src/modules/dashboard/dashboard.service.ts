import {
  ContributionStatus,
  ExpenseStatus,
  MeetingStatus,
  NoticeAudience,
  Prisma,
} from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';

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

  async member(userId: string) {
    const profile = await prisma.memberProfile.findUnique({ where: { userId } });
    if (!profile) throw AppError.notFound('No member profile linked to this account');

    const now = new Date();
    const [dues, history, notices, meetings] = await Promise.all([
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
    ]);

    const outstanding = dues.reduce((sum, d) => sum + (num(d.amountDue) - num(d.amountPaid)), 0);

    return {
      profile: {
        id: profile.id,
        membershipNo: profile.membershipNo,
        fullName: profile.fullName,
        status: profile.status,
        monthlyContributionAmount: num(profile.monthlyContributionAmount),
      },
      outstanding,
      dues,
      paymentHistory: history,
      notices,
      upcomingMeetings: meetings,
    };
  },
};
