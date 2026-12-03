import type { LucideIcon } from 'lucide-react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn, formatCurrency, toBengaliDigits } from '@/lib/utils';

export type Trend = 'up' | 'down' | 'neutral';

export interface StatCardProps {
  label:       string;
  value:       number | string;
  sub?:        string;
  icon:        LucideIcon;
  iconCls:     string;
  accentBorder?: string;
  isCurrency?: boolean;
  trend?:      Trend;
  trendLabel?: string;
  loading?:    boolean;
}

function TrendBadge({ trend, label }: { trend: Trend; label?: string }) {
  if (trend === 'up') return (
    <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-emerald-600">
      <TrendingUp className="h-3 w-3" />{label}
    </span>
  );
  if (trend === 'down') return (
    <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-red-500">
      <TrendingDown className="h-3 w-3" />{label}
    </span>
  );
  return (
    <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-muted-foreground">
      <Minus className="h-3 w-3" />{label}
    </span>
  );
}

export function StatCard({
  label, value, sub, icon: Icon, iconCls, accentBorder,
  isCurrency, trend, trendLabel, loading,
}: StatCardProps) {
  const displayValue = loading
    ? '—'
    : isCurrency
    ? formatCurrency(Number(value))
    : toBengaliDigits(value);

  return (
    <div className={cn(
      'relative overflow-hidden rounded-xl border bg-card shadow-sm',
      'hover:shadow-md transition-all duration-200 group',
      accentBorder,
    )}>
      <div className="p-5">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {label}
            </p>
            <p className={cn(
              'mt-2 font-bold text-foreground',
              loading ? 'animate-pulse text-muted-foreground text-2xl' : '',
              !loading && typeof displayValue === 'string' && displayValue.length > 10
                ? 'text-xl'
                : 'text-2xl',
            )}>
              {displayValue}
            </p>
            <div className="mt-1.5 flex items-center gap-2 flex-wrap min-h-[18px]">
              {sub && <span className="text-xs text-muted-foreground">{sub}</span>}
              {trend && trendLabel && !loading && (
                <TrendBadge trend={trend} label={trendLabel} />
              )}
            </div>
          </div>
          <div className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ml-3',
            'shadow-sm group-hover:scale-110 transition-transform duration-200',
            iconCls,
          )}>
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function StatCardSkeleton() {
  return (
    <div className="rounded-xl border bg-card p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div className="flex-1 space-y-2.5">
          <div className="h-3 w-28 rounded-md bg-muted animate-pulse" />
          <div className="h-7 w-36 rounded-md bg-muted animate-pulse" />
          <div className="h-3 w-20 rounded-md bg-muted animate-pulse" />
        </div>
        <div className="h-11 w-11 rounded-xl bg-muted animate-pulse" />
      </div>
    </div>
  );
}
