/**
 * Horizontal summary bar shared across all report pages.
 * Shows 3-4 key totals with coloured accents.
 * Mobile: 2 columns · Desktop: one column per item (up to 4).
 */
import { cn, formatCurrency } from '@/lib/utils';

export interface SummaryItem {
  label:  string;
  value:  string | number;
  accent: string;   // Tailwind class e.g. 'text-blue-700'
  currency?: boolean;
}

// Static Tailwind classes so they're not purged (no dynamic string building).
const SM_COLS: Record<number, string> = {
  1: 'sm:grid-cols-1',
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-3',
  4: 'sm:grid-cols-4',
};

export function ReportSummaryBar({ items }: { items: SummaryItem[] }) {
  const cols = Math.min(items.length, 4);

  return (
    <div className={cn('grid gap-3 grid-cols-2', SM_COLS[cols] ?? 'sm:grid-cols-4')}>
      {items.map(item => (
        <div key={item.label}
             className="rounded-xl border bg-card p-4 shadow-sm text-center">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {item.label}
          </p>
          <p className={cn('mt-1.5 text-lg sm:text-xl font-bold tabular-nums', item.accent)}>
            {item.currency && typeof item.value === 'number'
              ? formatCurrency(item.value)
              : item.value}
          </p>
        </div>
      ))}
    </div>
  );
}
