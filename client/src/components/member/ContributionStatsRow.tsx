/**
 * Four contribution stat cards — Expected · Paid · Due · Rate
 * Derived from useMemberDue data (expectedTotal, totalPaid, outstanding).
 */
import { useState } from 'react';
import { TrendingUp, TrendingDown, CheckCircle2, AlertTriangle, Target, Landmark } from 'lucide-react';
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

// ── Foundation fund card (clickable → details modal) ───────────────────────────

type Foundation = NonNullable<MemberDashboardData['foundation']>;

function FoundationModal({ foundation, onClose }: { foundation: Foundation; onClose: () => void }) {
  const rows = [
    { label: 'চাঁদা আদায়', value: foundation.contributionIncome, cls: 'text-emerald-700', icon: TrendingUp },
    { label: 'অনুদান',     value: foundation.donationIncome,     cls: 'text-emerald-700', icon: TrendingUp },
    { label: 'মোট খরচ',    value: foundation.totalExpenses,      cls: 'text-red-600',     icon: TrendingDown },
  ];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-card shadow-xl animate-fade-in">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Landmark className="h-5 w-5 text-primary" />ফাউন্ডেশনের তহবিল
          </h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xl">✕</button>
        </div>
        <div className="p-6 space-y-4">
          <div className="rounded-xl bg-primary/10 p-4 text-center">
            <p className="text-xs text-muted-foreground">বর্তমান তহবিল (নিট)</p>
            <p className="text-2xl font-bold text-foreground tabular-nums">{formatCurrency(foundation.netBalance)}</p>
          </div>
          <div className="space-y-2">
            {rows.map(r => (
              <div key={r.label} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <r.icon className={cn('h-3.5 w-3.5', r.cls)} />{r.label}
                </span>
                <span className={cn('font-semibold tabular-nums', r.cls)}>{formatCurrency(r.value)}</span>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground text-center">
            নিট তহবিল = (চাঁদা আদায় + অনুদান) − মোট খরচ
          </p>
          <button onClick={onClose} className="w-full rounded-xl border py-2.5 text-sm font-medium hover:bg-muted">
            বন্ধ
          </button>
        </div>
      </div>
    </div>
  );
}

function FoundationFundCard({ foundation }: { foundation: Foundation }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="text-left rounded-xl border bg-card p-5 shadow-sm hover:shadow-md transition-shadow duration-200 border-t-2 border-t-primary"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              ফাউন্ডেশনের তহবিল
            </p>
            <p className="mt-2 text-xl font-bold truncate text-foreground">
              {formatCurrency(foundation.netBalance)}
            </p>
            <p className="mt-1 text-xs text-primary">বিস্তারিত দেখুন →</p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary shadow-sm">
            <Landmark className="h-5 w-5" />
          </div>
        </div>
      </button>
      {open && <FoundationModal foundation={foundation} onClose={() => setOpen(false)} />}
    </>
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
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {[1,2,3,4,5].map(i => <StatSkeleton key={i} />)}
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
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {cards.map(c => <StatCard key={c.label} {...c} />)}
      <RateCard rate={rate} />
      {dashboard?.foundation && <FoundationFundCard foundation={dashboard.foundation} />}
    </div>
  );
}
