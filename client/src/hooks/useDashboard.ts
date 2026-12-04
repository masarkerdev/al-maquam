/**
 * React Query hooks that power the admin dashboard.
 *
 * KPI data    : /dashboard/admin · /members/stats · /reports/financial-summary
 * Expense chart: /expenses/yearly-report  (full year in one call → byMonth)
 * Collection  : 12 parallel /contributions/monthly-report calls (staleTime 10 min)
 * Matrix      : /dashboard/monthly-matrix  (member × month grid for one year)
 */

import { useQuery, useQueries } from '@tanstack/react-query';
import { dashboardApi } from '@/api/dashboard.api';
import type {
  CollectionChartPoint,
  ExpenseChartPoint,
  ContributionMonthlyData,
} from '@/types/dashboard.types';

const MONTH_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

// ── KPI hooks ─────────────────────────────────────────────────────────────────

export function useAdminDashboard() {
  return useQuery({
    queryKey: ['dashboard', 'admin'],
    queryFn:  async () => { const { data } = await dashboardApi.getAdmin(); return data.data; },
    staleTime: 1000 * 60 * 2,
    // Refetch whenever the admin opens the dashboard, so figures stay current
    // after recording/approving payments elsewhere (cached data shows instantly
    // while fresh data loads in the background).
    refetchOnMount: 'always',
  });
}

export function useMemberStats() {
  return useQuery({
    queryKey: ['members', 'stats'],
    queryFn:  async () => { const { data } = await dashboardApi.getMemberStats(); return data.data; },
    staleTime: 1000 * 60 * 5,
    refetchOnMount: 'always',
  });
}

export function useFinancialSummary() {
  return useQuery({
    queryKey: ['reports', 'financial-summary'],
    queryFn:  async () => { const { data } = await dashboardApi.getFinancialSummary(); return data.data; },
    staleTime: 1000 * 60 * 5,
    refetchOnMount: 'always',
  });
}

// ── Monthly matrix hook ───────────────────────────────────────────────────────

export function useMonthlyMatrix(year: number) {
  return useQuery({
    queryKey: ['dashboard', 'monthly-matrix', year],
    queryFn:  async () => { const { data } = await dashboardApi.getMonthlyMatrix(year); return data.data; },
    staleTime: 1000 * 60 * 5,
    refetchOnMount: 'always',
  });
}

// ── Chart hooks ───────────────────────────────────────────────────────────────

export function useExpenseChart(year: number) {
  return useQuery({
    queryKey: ['expense-chart', year],
    queryFn:  async () => {
      const { data } = await dashboardApi.getExpenseYearly(year);
      const points: ExpenseChartPoint[] = data.data.byMonth.map((m) => ({
        month: MONTH_SHORT[m.month - 1],
        total: m.total,
        count: m.count,
      }));
      return { points, summary: data.data.summary, byCategory: data.data.byCategory };
    },
    staleTime: 1000 * 60 * 10,
  });
}

export function useCollectionChart(year: number) {
  const now   = new Date();
  const limit = year < now.getFullYear() ? 12 : now.getMonth() + 1;

  const results = useQueries({
    queries: Array.from({ length: 12 }, (_, i) => {
      const month = i + 1;
      return {
        queryKey:  ['contribution-monthly', year, month],
        queryFn:   async (): Promise<ContributionMonthlyData | null> => {
          if (month > limit) return null;
          const { data } = await dashboardApi.getContributionMonthly(year, month);
          return data.data;
        },
        staleTime: 1000 * 60 * 10,
        enabled:   month <= limit,
      };
    }),
  });

  const isLoading = results.some((r) => r.isLoading);
  const isError   = results.some((r) => r.isError);

  const points: CollectionChartPoint[] = results.map((r, i) => {
    const d = r.data;
    return {
      month:          MONTH_SHORT[i],
      monthFull:      d?.period.monthName ?? MONTH_SHORT[i],
      totalDue:       d?.summary.totalDue       ?? 0,
      totalCollected: d?.summary.totalCollected  ?? 0,
      collectionRate: d?.summary.collectionRate  ?? 0,
    };
  });

  // Expose the current month's full data for the donut chart
  const currentMonthData = results[now.getMonth()]?.data ?? null;

  return { points, currentMonthData, isLoading, isError };
}
