import { apiClient } from './client';
import type { ApiResponse } from '@/types/api.types';
import type {
  AdminDashboardData,
  MemberStatsData,
  FinancialSummaryData,
  ExpenseYearlyData,
  ContributionMonthlyData,
  MemberDashboardData,
  MemberDueData,
} from '@/types/dashboard.types';

export const dashboardApi = {
  // ── Admin ─────────────────────────────────────────────────────────────────

  getAdmin: () =>
    apiClient.get<ApiResponse<AdminDashboardData>>('/dashboard/admin'),

  getMemberStats: () =>
    apiClient.get<ApiResponse<MemberStatsData>>('/members/stats'),

  getFinancialSummary: (from?: Date, to?: Date) => {
    const params: Record<string, string> = {};
    if (from) params.from = from.toISOString();
    if (to)   params.to   = to.toISOString();
    return apiClient.get<ApiResponse<FinancialSummaryData>>(
      '/reports/financial-summary',
      { params },
    );
  },

  getExpenseYearly: (year: number, approvedOnly = true) =>
    apiClient.get<ApiResponse<ExpenseYearlyData>>('/expenses/yearly-report', {
      params: { year, approvedOnly },
    }),

  getContributionMonthly: (year: number, month: number) =>
    apiClient.get<ApiResponse<ContributionMonthlyData>>('/contributions/monthly-report', {
      params: { year, month },
    }),

  // ── Member ─────────────────────────────────────────────────────────────────

  /** Member self-view: profile, dues, payment history, notices, meetings */
  getMember: () =>
    apiClient.get<ApiResponse<MemberDashboardData>>('/dashboard/member'),

  /**
   * Cumulative due breakdown for one member:
   *   expected = monthsElapsed × 5 000 BDT
   *   outstanding = expected − totalPaid
   */
  getMemberDue: (memberId: string) =>
    apiClient.get<ApiResponse<MemberDueData>>(
      `/contributions/member/${memberId}/due`,
    ),
};
