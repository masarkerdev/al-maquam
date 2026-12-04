/**
 * React Query hooks for the member self-service dashboard.
 *
 * Two queries fire in sequence:
 *   1. useMemberDashboard  → /dashboard/member  (profile + dues + history + notices)
 *   2. useMemberDue        → /contributions/member/:id/due  (expected total, rate)
 *      enabled only after the profile id is available from query 1.
 */

import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '@/api/dashboard.api';

export function useMemberDashboard() {
  return useQuery({
    queryKey: ['dashboard', 'member'],
    queryFn:  async () => {
      const { data } = await dashboardApi.getMember();
      return data.data;
    },
    staleTime: 1000 * 60 * 2, // 2 min
    refetchOnMount: 'always', // fresh data each time the dashboard opens
    retry: 1,
  });
}

/** Cumulative expected vs paid breakdown — enabled once we have a profile id. */
export function useMemberDue(memberId: string | undefined) {
  return useQuery({
    queryKey: ['member-due', memberId],
    queryFn:  async () => {
      const { data } = await dashboardApi.getMemberDue(memberId!);
      return data.data;
    },
    enabled:  !!memberId,
    staleTime: 1000 * 60 * 5, // 5 min
    retry: 1,
  });
}
