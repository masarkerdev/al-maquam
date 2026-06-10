/**
 * Horizontal summary bar shared across all report pages.
 * Shows 3-4 key totals with coloured accents.
 */
import { cn, formatCurrency } from '@/lib/utils';

export interface SummaryItem {
  label:  string;
  value:  string | number;
  accent: string;   // Tailwind class e.g. 'text-blue-700'
  currency?: boolean;
}

export function ReportSummaryBar({ items }: { items: SummaryItem[] }) {
  return (
    <div className={`grid gap-3 sm:grid-cols-${Math.min(items.length, 4)}`}
         style={{ gridTemplateColumns: `repeat(${Math.min(items.length, 4)}, minmax(0,1fr))` }}>
      {items.map(item => (
        <div key={item.label}
             className="rounded-xl border bg-card p-4 shadow-sm text-center">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {item.label}
          </p>
          <p className={cn('mt-1.5 text-xl font-bold tabular-nums', item.accent)}>
            {item.currency && typeof item.value === 'number'
              ? formatCurrency(item.value)
              : item.value}
          </p>
        </div>
      ))}
    </div>
  );
}
