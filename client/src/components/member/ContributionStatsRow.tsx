/**
 * Four contribution stat cards — Expected · Paid · Due · Rate
 * Derived from useMemberDue data (expectedTotal, totalPaid, outstanding).
 */
import { TrendingUp, CheckCircle2, AlertTriangle, Target } from 'lucide-react';
import { cn, formatCurrency, toBengaliDigits } from '@/lib/utils';
import type { MemberDueData, MemberDashboardData } from '@/types/dashboard.types';

// ── Skeleton ──────────────────────────────────────────────────────────────────

function StatSkeleton() {
  return (
    <div className="rounded-xl border bg-card p-5 shadow-sm animate-pulse">
      <div className="flex items-start justify-between">
        <div className="space-y-2.5">
          <div className="h-3 w-24 rounded bg-muted" />
          <div className="h-7 w-32 rounded bg-muted" />
          <div className="h-3 w-16 rounded bg-muted" />
        </div>
        <div className="h-10 w-10 rounded-xl bg-muted" />
      </div>
    </div>
  );
}

// ── Single stat card ──────────────────────────────────────────────────────────

interface StatProps {
  label:       string;
  value:       string;
  sub?:        string;
  icon:        React.ElementType;
  iconCls:     string;
  accent:      string;
  valueColor?: string;
}

function StatCard({ label, value, sub, icon: Icon, iconCls, accent, valueColor }: StatProps) {
  return (
    <div className={cn(
      'rounded-xl border bg-card p-5 shadow-sm',
      'hover:shadow-md transition-shadow duration-200',
      accent,
    )}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {label}
          </p>
          <p className={cn(
            'mt-2 text-xl font-bold truncate',
            valueColor ?? 'text-foreground',
          )}>
            {value}
          </p>
          {sub && (
            <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
          )}
        </div>
        <div className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm',
          iconCls,
        )}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

// ── Rate card (special visual) ────────────────────────────────────────────────

function RateCard({ rate, loading }: { rate: number; loading?: boolean }) {
  const colour =
    rate >= 80 ? { bar: 'bg-emerald-500', text: 'text-emerald-700', bg: 'bg-emerald-100' } :
    rate >= 50 ? { bar: 'bg-amber-500',   text: 'text-amber-700',   bg: 'bg-amber-100'   } :
                 { bar: 'bg-red-500',      text: 'text-red-700',     bg: 'bg-red-100'     };

  if (loading) return <StatSkeleton />;

  return (
    <div className="rounded-xl border bg-card p-5 shadow-sm border-t-2 border-t-slate-300 hover:shadow-md transition-shadow duration-200">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            আদায়ের হার
          </p>
          <p className={cn('mt-2 text-2xl font-bold', colour.text)}>
            {toBengaliDigits(rate.toFixed(1))}%
          </p>
          <div className="mt-3 h-1.5 w-full rounded-full bg-muted overflow-hidden">
            <div
              className={cn('h-full rounded-full transition-all duration-700', colour.bar)}
              style={{ width: `${Math.min(100, rate)}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {rate >= 80 ? 'চমৎকার অবস্থা' : rate >= 50 ? 'আংশিক পরিশোধ' : 'ব্যবস্থা নিন'}
          </p>
        </div>
        <div className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
          colour.bg,
        )}>
          <Target className={cn('h-5 w-5', colour.text)} />
        </div>
      </div>
    </div>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────

interface Props {
  due?:          MemberDueData;
  dashboard?:    MemberDashboardData;
  dueLoading?:   boolean;
  dashLoading?:  boolean;
}

export function ContributionStatsRow({ due, dashboard, dueLoading, dashLoading }: Props) {
  const loading = dueLoading || dashLoading;
  const outstanding = due?.outstanding ?? dashboard?.outstanding ?? 0;

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1,2,3,4].map(i => <StatSkeleton key={i} />)}
      </div>
    );
  }

  const expectedTotal = due?.expectedTotal ?? 0;
  const totalPaid     = due?.totalPaid     ?? 0;
  // Cap at 100% — advance / back-dated payments can exceed the expected base,
  // but a "collection rate" should never read above fully-paid.
  const rate          = expectedTotal > 0 ? Math.min(100, (totalPaid / expectedTotal) * 100) : 0;

  const cards: StatProps[] = [
    {
      label:      'মোট প্রত্যাশিত',
      value:      formatCurrency(expectedTotal),
      sub:        due ? `${toBengaliDigits(due.monthsElapsed)} মাস × ৳${toBengaliDigits((due.ratePerMonth ?? 5000).toLocaleString())}` : '—',
      icon:       TrendingUp,
      iconCls:    'bg-blue-100 text-blue-700',
      accent:     'border-t-2 border-t-blue-500',
    },
    {
      label:      'মোট পরিশোধিত',
      value:      formatCurrency(totalPaid),
      sub:        `${toBengaliDigits(dashboard?.paymentHistory.length ?? 0)}টি পেমেন্ট`,
      icon:       CheckCircle2,
      iconCls:    'bg-emerald-100 text-emerald-700',
      accent:     'border-t-2 border-t-emerald-500',
      valueColor: 'text-emerald-700',
    },
    {
      label:      'বকেয়া',
      value:      formatCurrency(outstanding),
      sub:        outstanding === 0
        ? 'সব বকেয়া পরিশোধিত 🎉'
        : `${toBengaliDigits(dashboard?.dues.length ?? 0)}টি মাস বাকি`,
      icon:       AlertTriangle,
      iconCls:    outstanding > 0 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700',
      accent:     outstanding > 0 ? 'border-t-2 border-t-amber-500' : 'border-t-2 border-t-emerald-400',
      valueColor: outstanding > 0 ? 'text-amber-700' : 'text-emerald-700',
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(c => <StatCard key={c.label} {...c} />)}
      <RateCard rate={rate} />
    </div>
  );
}
