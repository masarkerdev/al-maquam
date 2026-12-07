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
import { useAuthStore }             from '@/store/auth.store';
import { useMemberDashboard, useMemberDue } from '@/hooks/useMemberDashboard';
import { MemberProfileCard }        from '@/components/member/MemberProfileCard';
import { ContributionStatsRow }     from '@/components/member/ContributionStatsRow';
import { MyShareCard }              from '@/components/member/MyShareCard';
import { MyShareProjectsCard }      from '@/components/member/MyShareProjectsCard';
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

      {/* ── আমার অংশীদারিত্ব ─────────────────────────────────────────────────── */}
      <MyShareCard equity={dashboard?.equity} />

      {/* ── আমার শেয়ার প্রজেক্ট ──────────────────────────────────────────────── */}
      <MyShareProjectsCard projects={dashboard?.shareProjects} settlements={dashboard?.shareSettlements} />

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
        memberName={dashboard?.profile.fullName ?? ''}
        membershipNo={dashboard?.profile.membershipNo ?? ''}
      />

    </div>
  );
}
