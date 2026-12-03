/**
 * Member-by-month contribution matrix.
 *
 * Rows   = members (new members appear automatically as new rows)
 * Cols   = Jan → Dec of the selected year (defaults to the current year,
 *          so it rolls to 2027 etc. on its own)
 * Cells  = how much that member paid that month
 * Footer = per-month column totals + grand total
 *
 * Data: useMonthlyMatrix(year) → /dashboard/monthly-matrix
 */
import { useState } from 'react';
import { CalendarRange, ChevronLeft, ChevronRight, Users } from 'lucide-react';
import { cn, formatCurrency, toBengaliDigits } from '@/lib/utils';
import { MONTH_NAMES_SHORT } from '@/lib/constants';
import { useMonthlyMatrix } from '@/hooks/useDashboard';

// 0 shows as a dim dash (like the empty cells in a ledger sheet)
const fmt = (n: number) => (n > 0 ? toBengaliDigits(n.toLocaleString()) : '—');

// ── Skeleton ──────────────────────────────────────────────────────────────────

function Skeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 animate-pulse" style={{ animationDelay: `${i * 60}ms` }}>
          <div className="h-8 w-40 rounded bg-muted shrink-0" />
          <div className="h-8 flex-1 rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}

// ── Empty state ────────────────────────────────────────────────────────────────

function Empty({ year }: { year: number }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-center">
      <Users className="h-8 w-8 text-muted-foreground/30 mb-3" />
      <p className="text-sm font-medium text-foreground">{toBengaliDigits(year)} সালের কোনো সদস্য তথ্য নেই</p>
      <p className="mt-1 text-xs text-muted-foreground">
        {toBengaliDigits(year)} সালের চাঁদা রেকর্ড হলে এখানে দেখা যাবে।
      </p>
    </div>
  );
}

// ── Main widget ─────────────────────────────────────────────────────────────────

export function MonthlyContributionMatrix() {
  const currentYear  = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;
  const [year, setYear] = useState(currentYear);

  const { data, isLoading } = useMonthlyMatrix(year);

  const rows          = data?.rows ?? [];
  const monthlyTotals = data?.monthlyTotals ?? Array(12).fill(0);
  const grandTotal    = data?.grandTotal ?? 0;
  const yy            = toBengaliDigits(String(year).slice(-2));

  const isCurrentCol = (i: number) => year === currentYear && i + 1 === currentMonth;

  return (
    <div className="rounded-xl border bg-card shadow-sm">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
        <div className="flex items-center gap-2">
          <CalendarRange className="h-4 w-4 text-muted-foreground shrink-0" />
          <div>
            <p className="text-sm font-semibold text-foreground">সদস্যভিত্তিক মাসিক চাঁদা</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              কে কত দিয়েছে, মাসে মাসে · পরিমাণ ৳ (টাকা)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Year stepper */}
          <div className="flex items-center gap-0.5 rounded-lg border bg-card px-1 py-0.5">
            <button
              onClick={() => setYear((y) => y - 1)}
              className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              aria-label="আগের বছর"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[3rem] text-center text-sm font-semibold text-foreground tabular-nums">
              {toBengaliDigits(year)}
            </span>
            <button
              onClick={() => setYear((y) => Math.min(currentYear, y + 1))}
              disabled={year >= currentYear}
              className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              aria-label="পরের বছর"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Grand total badge */}
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700 whitespace-nowrap">
            {formatCurrency(grandTotal)}
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="p-3">
        {isLoading ? (
          <Skeleton />
        ) : rows.length === 0 ? (
          <Empty year={year} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              {/* Head */}
              <thead>
                <tr className="text-xs text-muted-foreground">
                  <th className="sticky left-0 z-20 bg-card px-3 py-2 text-left font-semibold border-b">
                    সদস্য
                  </th>
                  {MONTH_NAMES_SHORT.map((m, i) => (
                    <th
                      key={m}
                      className={cn(
                        'px-2.5 py-2 text-right font-semibold whitespace-nowrap border-b',
                        isCurrentCol(i) && 'text-primary',
                      )}
                    >
                      {m}<span className="opacity-50"> {yy}</span>
                    </th>
                  ))}
                  <th className="sticky right-0 z-20 bg-card px-3 py-2 text-right font-semibold border-b">
                    মোট
                  </th>
                </tr>
              </thead>

              {/* Body */}
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="group border-b last:border-b-0 hover:bg-muted/30">
                    {/* Sticky member cell */}
                    <td className="sticky left-0 z-10 bg-card group-hover:bg-muted/30 px-3 py-2 transition-colors">
                      <div className="flex items-center gap-2.5">
                        <span className="w-5 text-right text-xs text-muted-foreground tabular-nums shrink-0">
                          {toBengaliDigits(r.serial)}
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium text-foreground truncate max-w-[150px]">{r.fullName}</p>
                          <p className="text-[10px] font-mono text-muted-foreground">{r.membershipNo}</p>
                        </div>
                      </div>
                    </td>

                    {/* Month cells */}
                    {r.months.map((amt, i) => (
                      <td
                        key={i}
                        className={cn(
                          'px-2.5 py-2 text-right tabular-nums whitespace-nowrap',
                          amt > 0 ? 'text-foreground' : 'text-muted-foreground/40',
                          isCurrentCol(i) && 'bg-primary/5',
                        )}
                      >
                        {fmt(amt)}
                      </td>
                    ))}

                    {/* Sticky total cell */}
                    <td className="sticky right-0 z-10 bg-card group-hover:bg-muted/30 px-3 py-2 text-right font-bold text-emerald-700 tabular-nums whitespace-nowrap transition-colors">
                      {fmt(r.total)}
                    </td>
                  </tr>
                ))}
              </tbody>

              {/* Footer totals */}
              <tfoot>
                <tr className="bg-muted/50 font-semibold">
                  <td className="sticky left-0 z-10 bg-muted/50 px-3 py-2.5 text-foreground whitespace-nowrap">
                    মোট ({toBengaliDigits(rows.length)})
                  </td>
                  {monthlyTotals.map((t, i) => (
                    <td
                      key={i}
                      className={cn(
                        'px-2.5 py-2.5 text-right tabular-nums whitespace-nowrap text-foreground',
                        isCurrentCol(i) && 'bg-primary/10',
                      )}
                    >
                      {fmt(t)}
                    </td>
                  ))}
                  <td className="sticky right-0 z-10 bg-muted/50 px-3 py-2.5 text-right font-bold text-emerald-700 tabular-nums whitespace-nowrap">
                    {fmt(grandTotal)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
