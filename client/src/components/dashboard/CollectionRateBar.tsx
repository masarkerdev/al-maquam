/**
 * Compact current-month collection status bar.
 * Shows due, collected, outstanding as a segmented progress track.
 */
import { formatCurrency, toBengaliDigits } from '@/lib/utils';
import { cn } from '@/lib/utils';

interface CollectionRateBarProps {
  due:       number;
  collected: number;
  loading?:  boolean;
}

export function CollectionRateBar({ due, collected, loading }: CollectionRateBarProps) {
  const rate        = due > 0 ? (collected / due) * 100 : 0;
  const outstanding = Math.max(0, due - collected);
  const colour      = rate >= 80 ? 'bg-emerald-500' : rate >= 50 ? 'bg-amber-500' : 'bg-red-500';

  if (loading) {
    return (
      <div className="rounded-xl border bg-card shadow-sm p-5 space-y-3">
        <div className="h-3 w-40 rounded bg-muted animate-pulse" />
        <div className="h-3 rounded-full bg-muted animate-pulse" />
        <div className="flex justify-between">
          <div className="h-3 w-24 rounded bg-muted animate-pulse" />
          <div className="h-3 w-16 rounded bg-muted animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border bg-card shadow-sm p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-semibold text-foreground">এ মাসের আদায়</p>
        <span className={cn(
          'rounded-full px-2.5 py-0.5 text-xs font-semibold text-white',
          colour,
        )}>
          {toBengaliDigits(rate.toFixed(1))}%
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all duration-700 ease-out', colour)}
          style={{ width: `${Math.min(100, rate)}%` }}
        />
      </div>

      {/* Labels */}
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        {[
          { label: 'বিল',   value: formatCurrency(due),         cls: 'text-muted-foreground' },
          { label: 'আদায়',  value: formatCurrency(collected),    cls: 'text-blue-600' },
          { label: 'বকেয়া', value: formatCurrency(outstanding),  cls: outstanding > 0 ? 'text-red-500' : 'text-emerald-600' },
        ].map((item) => (
          <div key={item.label}>
            <p className={cn('text-sm font-bold', item.cls)}>{item.value}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">{item.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
