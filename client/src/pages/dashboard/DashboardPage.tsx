/**
 * Dashboard page — AdminDashboard for staff, MemberDashboard for members.
 */
import { useState } from 'react';
import { Users, UserCheck, Banknote, TrendingDown, AlertCircle, Receipt } from 'lucide-react';
import { useAuthStore }      from '@/store/auth.store';
import { formatDate, formatCurrency, toBengaliDigits } from '@/lib/utils';

import {
  useAdminDashboard,
  useMemberStats,
  useFinancialSummary,
  useCollectionChart,
  useExpenseChart,
} from '@/hooks/useDashboard';

import { StatCard, StatCardSkeleton }   from '@/components/dashboard/StatCard';
import { BalanceCard }                  from '@/components/dashboard/BalanceCard';
import { CollectionChart }              from '@/components/dashboard/CollectionChart';
import { ExpenseChart }                 from '@/components/dashboard/ExpenseChart';
import { RecentActivity }               from '@/components/dashboard/RecentActivity';
import { CollectionRateBar }            from '@/components/dashboard/CollectionRateBar';
import { CollectionDonut }              from '@/components/dashboard/CollectionDonut';
import { ExpenseCategoryBreakdown }     from '@/components/dashboard/ExpenseCategoryBreakdown';
import { MonthlyContributionMatrix }    from '@/components/dashboard/MonthlyContributionMatrix';
import { MemberDashboardPage } from './MemberDashboardPage';

// ── Pending-expense banner ────────────────────────────────────────────────────

function PendingAlert({ count, amount }: { count: number; amount: number }) {
  if (count === 0) return null;
  return (
    <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 animate-fade-in">
      <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
      <p className="text-sm text-amber-800">
        <span className="font-semibold">{toBengaliDigits(count)}টি খরচ</span>
        {' '}(<span className="font-semibold">{formatCurrency(amount)}</span>)
        {' '}অনুমোদনের অপেক্ষায়।{' '}
        <a href="/expenses" className="underline font-medium">পর্যালোচনা →</a>
      </p>
    </div>
  );
}

// ── Admin dashboard ───────────────────────────────────────────────────────────

function AdminDashboard() {
  const now   = new Date();
  const [chartYear, setChartYear] = useState(now.getFullYear());

  const { data: admin,     isLoading: adminLoading   } = useAdminDashboard();
  const { data: members,   isLoading: membersLoading  } = useMemberStats();
  const { data: financial, isLoading: finLoading      } = useFinancialSummary();

  const {
    points:           colPoints,
    currentMonthData: currentMonthContrib,
    isLoading:        colLoading,
  } = useCollectionChart(chartYear);

  const { data: expData, isLoading: expLoading } = useExpenseChart(chartYear);

  const loading = adminLoading || membersLoading || finLoading;

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">অ্যাডমিন ড্যাশবোর্ড</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {formatDate(now, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <div className="hidden sm:flex items-center gap-2 rounded-lg border bg-card px-3 py-2 shadow-sm">
          <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs text-muted-foreground">লাইভ ডেটা</span>
        </div>
      </div>

      {/* Pending expense alert */}
      {!loading && admin && admin.pendingExpenses.count > 0 && (
        <PendingAlert count={admin.pendingExpenses.count} amount={admin.pendingExpenses.amount} />
      )}

      {/* ── KPI cards ──────────────────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">

        {loading ? <StatCardSkeleton /> : (
          <StatCard
            label="মোট সদস্য"
            value={members?.total ?? 0}
            sub={`এ মাসে ${toBengaliDigits(members?.newThisMonth ?? 0)} জন নতুন`}
            icon={Users}
            iconCls="bg-blue-100 text-blue-700"
            accentBorder="border-t-2 border-t-blue-500"
            trend={members?.newThisMonth ? 'up' : 'neutral'}
            trendLabel={members?.newThisMonth ? `+${toBengaliDigits(members.newThisMonth)} নতুন` : 'স্থিতিশীল'}
          />
        )}

        {loading ? <StatCardSkeleton /> : (
          <StatCard
            label="সক্রিয় সদস্য"
            value={members?.active ?? 0}
            sub={`${toBengaliDigits(members?.inactive ?? 0)} নিষ্ক্রিয় · ${toBengaliDigits(members?.suspended ?? 0)} স্থগিত`}
            icon={UserCheck}
            iconCls="bg-emerald-100 text-emerald-700"
            accentBorder="border-t-2 border-t-emerald-500"
          />
        )}

        {loading ? <StatCardSkeleton /> : (
          <StatCard
            label="মোট আদায়"
            value={financial?.totalIncome ?? 0}
            sub="সর্বমোট চাঁদা + অনুদান"
            icon={Banknote}
            iconCls="bg-green-100 text-green-700"
            accentBorder="border-t-2 border-t-green-500"
            isCurrency
          />
        )}

        {loading ? <StatCardSkeleton /> : (
          <StatCard
            label="মোট খরচ"
            value={financial?.totalExpenses ?? 0}
            sub="অনুমোদিত ও পরিশোধিত (সর্বমোট)"
            icon={TrendingDown}
            iconCls="bg-red-100 text-red-600"
            accentBorder="border-t-2 border-t-red-400"
            isCurrency
          />
        )}

        {/* Balance card spans 2 cols on small grids */}
        <div className="sm:col-span-2 lg:col-span-1">
          <BalanceCard
            netBalance={financial?.netBalance ?? admin?.netBalance ?? 0}
            totalIncome={financial?.totalIncome ?? 0}
            totalExpenses={financial?.totalExpenses ?? 0}
            loading={loading}
          />
        </div>

      </div>

      {/* Current-month collection bar */}
      <CollectionRateBar
        due={admin?.currentMonth.due ?? 0}
        collected={admin?.currentMonth.collected ?? 0}
        loading={adminLoading}
      />

      {/* ── Member contributions by month (matrix) ─────────────────────────── */}
      <MonthlyContributionMatrix />

      {/* ── Main charts row ────────────────────────────────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-2">
        <CollectionChart
          data={colPoints}
          loading={colLoading}
          year={chartYear}
          onYearChange={setChartYear}
        />
        <ExpenseChart
          data={expData?.points ?? []}
          loading={expLoading}
          year={chartYear}
          onYearChange={setChartYear}
        />
      </div>

      {/* ── Secondary row: donut + category + pending ──────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-3">
        <CollectionDonut data={currentMonthContrib ?? undefined} loading={colLoading} />
        <ExpenseCategoryBreakdown
          categories={expData?.byCategory ?? []}
          loading={expLoading}
          year={chartYear}
        />

        {/* Pending approvals + member coverage */}
        <div className="space-y-4">
          <div className="rounded-xl border bg-card shadow-sm p-5">
            <div className="flex items-center gap-2 mb-4">
              <Receipt className="h-4 w-4 text-muted-foreground" />
              <p className="text-sm font-semibold text-foreground">অনুমোদনের অপেক্ষায়</p>
            </div>
            {adminLoading ? (
              <div className="space-y-2">
                <div className="h-8 w-14 rounded bg-muted animate-pulse" />
                <div className="h-3 w-40 rounded bg-muted animate-pulse" />
              </div>
            ) : (
              <>
                <p className="text-3xl font-bold text-foreground">
                  {toBengaliDigits(admin?.pendingExpenses.count ?? 0)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {admin?.pendingExpenses.count
                    ? `${formatCurrency(admin.pendingExpenses.amount)} পর্যালোচনার জন্য`
                    : 'কিছু বাকি নেই'}
                </p>
                {(admin?.pendingExpenses.count ?? 0) > 0 && (
                  <a href="/expenses" className="mt-3 inline-block text-xs font-medium text-primary hover:underline">
                    খরচ পর্যালোচনা →
                  </a>
                )}
              </>
            )}
          </div>

          <div className="rounded-xl border bg-card shadow-sm p-5">
            <p className="text-sm font-semibold text-foreground mb-4">সদস্য পরিসংখ্যান</p>
            {membersLoading ? (
              <div className="space-y-3">
                {[0,1,2].map((i) => (
                  <div key={i} className="space-y-1.5">
                    <div className="flex justify-between">
                      <div className="h-3 w-24 rounded bg-muted animate-pulse" />
                      <div className="h-3 w-8 rounded bg-muted animate-pulse" />
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-muted animate-pulse" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3.5">
                {[
                  { label: 'অ্যাকাউন্ট আছে', value: members?.withAccount ?? 0,    total: members?.total ?? 1, color: '#3b82f6' },
                  { label: 'ছবি আছে',       value: members?.withPhoto ?? 0,      total: members?.total ?? 1, color: '#a78bfa' },
                  { label: 'এ মাসে নতুন',   value: members?.newThisMonth ?? 0,   total: members?.active ?? 1, color: '#10b981' },
                ].map((row) => {
                  const pct = Math.min(100, row.total > 0 ? (row.value / row.total) * 100 : 0);
                  return (
                    <div key={row.label}>
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="text-muted-foreground">{row.label}</span>
                        <span className="font-semibold text-foreground">{toBengaliDigits(row.value)}</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{ width: `${pct}%`, backgroundColor: row.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Recent activity (full width) ──────────────────────────────────── */}
      <RecentActivity entries={admin?.recentActivity ?? []} loading={adminLoading} />

    </div>
  );
}

export function DashboardPage() {
  const { isStaff } = useAuthStore();
  return isStaff() ? <AdminDashboard /> : <MemberDashboardPage />;
}
