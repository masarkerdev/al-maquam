/**
 * Horizontal stacked bar showing top expense categories as % of total.
 * Uses data already returned by the yearly-report endpoint (no extra API call).
 */
import { formatCurrency, toBengaliDigits } from '@/lib/utils';

export interface CategoryRow {
  category:   string;
  label:      string;
  color:      string;
  total:      number;
  percentage: number;
}

interface Props {
  categories: CategoryRow[];
  loading?:   boolean;
  year:       number;
}

function SkeletonRows() {
  return (
    <div className="space-y-3">
      {[70, 50, 35, 20].map((w, i) => (
        <div key={i} className="space-y-1.5 animate-pulse">
          <div className="flex justify-between">
            <div className="h-3 w-20 rounded bg-muted" style={{ animationDelay: `${i * 80}ms` }} />
            <div className="h-3 w-12 rounded bg-muted" />
          </div>
          <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
            <div className="h-full rounded-full bg-muted-foreground/20" style={{ width: `${w}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ExpenseCategoryBreakdown({ categories, loading, year }: Props) {
  const visible = categories.filter((c) => c.total > 0).slice(0, 6);

  return (
    <div className="rounded-xl border bg-card shadow-sm">
      <div className="border-b px-5 py-4">
        <p className="text-sm font-semibold text-foreground">খাত অনুযায়ী খরচ</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          অনুমোদিত ও পরিশোধিত খরচের বিভাজন — {toBengaliDigits(year)}
        </p>
      </div>

      <div className="p-5">
        {loading ? (
          <SkeletonRows />
        ) : visible.length === 0 ? (
          <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
            {toBengaliDigits(year)} সালের কোনো খরচের তথ্য নেই
          </div>
        ) : (
          <div className="space-y-3.5">
            {visible.map((cat) => (
              <div key={cat.category}>
                <div className="flex items-center justify-between mb-1.5 text-xs">
                  <div className="flex items-center gap-2">
                    {/* Colour dot */}
                    <span
                      className="inline-block h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="text-foreground font-medium">{cat.label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">{toBengaliDigits(cat.percentage.toFixed(1))}%</span>
                    <span className="font-semibold text-foreground w-[70px] text-right">
                      {formatCurrency(cat.total)}
                    </span>
                  </div>
                </div>
                {/* Progress bar */}
                <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700 ease-out"
                    style={{
                      width: `${cat.percentage}%`,
                      backgroundColor: cat.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
