/**
 * Member self-service dashboard.
 *
 * Layout (desktop)
 * ─────────────────────────────────────────────────
 *  Profile card (full width)
 *  4 stat cards: Expected · Paid · Due · Rate
 *  Timeline (full width)
 *  [Due Contributions]  [Notice Board]   ← 2-column
 *  Monthly Contributions by Member (full width)
 *  Payment History (full width)
 * ─────────────────────────────────────────────────
 *
 * Data:
 *   useMemberDashboard → /dashboard/member
 *   useMemberDue       → /contributions/member/:id/due  (enabled after profile loads)
 */
import { useQueryClient }           from '@tanstack/react-query';
import { Landmark, TrendingUp, TrendingDown } from 'lucide-react';
import { formatCurrency }           from '@/lib/utils';
import { useAuthStore }             from '@/store/auth.store';
import { useMemberDashboard, useMemberDue } from '@/hooks/useMemberDashboard';
import { MemberProfileCard }        from '@/components/member/MemberProfileCard';
import { ContributionStatsRow }     from '@/components/member/ContributionStatsRow';
import { ContributionTimeline }     from '@/components/member/ContributionTimeline';
import { DueContributionsList }     from '@/components/member/DueContributionsList';
import { PaymentHistory }           from '@/components/member/PaymentHistory';
import { NoticeBoard }              from '@/components/member/NoticeBoard';
import { MonthlyContributionMatrix } from '@/components/dashboard/MonthlyContributionMatrix';

// ── No-profile fallback ────────────────────────────────────────────────────────

function NoProfileBanner() {
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 px-6 py-8 text-center">
      <p className="text-base font-semibold text-amber-900">
        আপনার অ্যাকাউন্টের সাথে কোনো সদস্য প্রোফাইল যুক্ত নেই
      </p>
      <p className="mt-1 text-sm text-amber-700">
        আপনার অ্যাকাউন্টটি একটি সদস্য প্রোফাইলের সাথে যুক্ত করতে অ্যাডমিনের সাথে যোগাযোগ করুন।
      </p>
    </div>
  );
}

// ── Main page ──────────────────────────────────────────────────────────────────

export function MemberDashboardPage() {
  const { user }                                = useAuthStore();
  const { data: dashboard, isLoading: dashLoad } = useMemberDashboard();
  const { data: due,       isLoading: dueLoad  } = useMemberDue(dashboard?.profile.id);
  const queryClient = useQueryClient();

  // After a member submits a payment, refetch so the "যাচাইয়ের অপেক্ষায়" status
  // shows immediately without a manual page refresh.
  const refreshMember = () => {
    queryClient.invalidateQueries({ queryKey: ['dashboard', 'member'] });
    queryClient.invalidateQueries({ queryKey: ['member-due'] });
  };

  // User must be authenticated (guaranteed by ProtectedRoute)
  if (!user) return null;

  // If the dashboard loaded but no profile exists, show a helpful message
  if (!dashLoad && !dashboard?.profile) return <NoProfileBanner />;

  return (
    <div className="space-y-6 animate-fade-in">

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">আমার ড্যাশবোর্ড</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {dashboard?.profile.fullName ?? user.email}
            {dashboard?.profile.membershipNo && (
              <> · <span className="font-mono">{dashboard.profile.membershipNo}</span></>
            )}
          </p>
        </div>
        {/* Refresh hint */}
        <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground">
          <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
          লাইভ
        </div>
      </div>

      {/* ── Foundation funds (transparency for members) ──────────────────────── */}
      {dashboard?.foundation && (
        <div className="rounded-2xl border bg-gradient-to-br from-primary/10 to-primary/5 p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/15 text-primary shrink-0">
              <Landmark className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                ফাউন্ডেশনের বর্তমান তহবিল
              </p>
              <p className="text-2xl font-bold text-foreground tabular-nums">
                {formatCurrency(dashboard.foundation.netBalance)}
              </p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
            <div className="rounded-xl border bg-card/70 p-3">
              <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                <TrendingUp className="h-3 w-3 text-emerald-600" />চাঁদা আদায়
              </p>
              <p className="text-sm font-semibold tabular-nums text-emerald-700">
                {formatCurrency(dashboard.foundation.contributionIncome)}
              </p>
            </div>
            <div className="rounded-xl border bg-card/70 p-3">
              <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                <TrendingUp className="h-3 w-3 text-emerald-600" />অনুদান
              </p>
              <p className="text-sm font-semibold tabular-nums text-emerald-700">
                {formatCurrency(dashboard.foundation.donationIncome)}
              </p>
            </div>
            <div className="rounded-xl border bg-card/70 p-3 col-span-2 sm:col-span-1">
              <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                <TrendingDown className="h-3 w-3 text-red-500" />মোট খরচ
              </p>
              <p className="text-sm font-semibold tabular-nums text-red-600">
                {formatCurrency(dashboard.foundation.totalExpenses)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Profile card ─────────────────────────────────────────────────────── */}
      {dashboard?.profile ? (
        <MemberProfileCard
          user={user}
          profile={dashboard.profile}
          due={due}
          loading={dashLoad}
        />
      ) : (
        <div className="rounded-2xl border bg-card h-56 animate-pulse" />
      )}

      {/* ── KPI stat row (Expected · Paid · Due · Rate) ─────────────────────── */}
      <ContributionStatsRow
        due={due}
        dashboard={dashboard}
        dueLoading={dueLoad}
        dashLoading={dashLoad}
      />

      {/* ── 12-month visual timeline ─────────────────────────────────────────── */}
      <ContributionTimeline
        history={dashboard?.paymentHistory ?? []}
        dues={dashboard?.dues ?? []}
        loading={dashLoad}
      />

      {/* ── Due contributions + Notice board ─────────────────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-2">
        <DueContributionsList
          dues={dashboard?.dues ?? []}
          loading={dashLoad}
          onSuccess={refreshMember}
        />
        <NoticeBoard
          notices={dashboard?.notices ?? []}
          loading={dashLoad}
        />
      </div>

      {/* ── Monthly contributions by member (shared ledger) ──────────────────── */}
      <MonthlyContributionMatrix />

      {/* ── Full payment history ─────────────────────────────────────────────── */}
      <PaymentHistory
        history={dashboard?.paymentHistory ?? []}
        loading={dashLoad}
      />

    </div>
  );
}
