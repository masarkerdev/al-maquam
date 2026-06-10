/**
 * Monthly expense trend chart — BarChart with:
 *   • Bars:  total approved/paid expenses per month (amber gradient)
 *   • Tooltip showing BDT value + expense count
 *   • Year selector
 */
import {
  ResponsiveContainer, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Cell,
} from 'recharts';
import { formatCurrency } from '@/lib/utils';
import type { ExpenseChartPoint } from '@/types/dashboard.types';

// ── Custom tooltip ────────────────────────────────────────────────────────────

function CustomTooltip({ active, payload, label }: {
  active?: boolean;
  payload?: { value: number; payload: ExpenseChartPoint }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const { value, payload: item } = payload[0];

  return (
    <div className="rounded-lg border bg-popover px-4 py-3 shadow-lg text-sm">
      <p className="mb-2 font-semibold text-foreground">{label}</p>
      <p className="text-amber-600">
        Expenses:{' '}
        <span className="font-semibold">{formatCurrency(value)}</span>
      </p>
      <p className="text-xs text-muted-foreground mt-1">
        {item.count} transaction{item.count !== 1 ? 's' : ''}
      </p>
    </div>
  );
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

function ChartSkeleton() {
  return (
    <div className="h-[260px] rounded-lg bg-muted animate-pulse flex items-end gap-2 px-4 pb-4 pt-8">
      {[30, 55, 70, 40, 85, 60, 45, 75, 50, 90, 65, 35].map((h, i) => (
        <div key={i} className="flex-1 rounded-sm bg-muted-foreground/20" style={{ height: `${h}%` }} />
      ))}
    </div>
  );
}

// ── Custom bar shape with top-radius ─────────────────────────────────────────

function RoundedBar(props: {
  x?: number; y?: number; width?: number; height?: number;
  fill?: string; value?: number;
}) {
  const { x = 0, y = 0, width = 0, height = 0, fill } = props;
  if (!height) return null;
  const r = Math.min(4, height / 2);
  return (
    <path
      d={`M${x},${y + height} L${x},${y + r} Q${x},${y} ${x + r},${y} L${x + width - r},${y} Q${x + width},${y} ${x + width},${y + r} L${x + width},${y + height} Z`}
      fill={fill}
    />
  );
}

// ── Main chart ────────────────────────────────────────────────────────────────

interface ExpenseChartProps {
  data:     ExpenseChartPoint[];
  loading:  boolean;
  year:     number;
  onYearChange?: (year: number) => void;
}

export function ExpenseChart({ data, loading, year, onYearChange }: ExpenseChartProps) {
  const hasData  = data.some((d) => d.total > 0);
  const maxTotal = Math.max(...data.map((d) => d.total), 1);

  // Determine current month for highlighting
  const now          = new Date();
  const currentMonth = now.getFullYear() === year ? now.getMonth() : -1;
  const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  return (
    <div className="rounded-xl border bg-card shadow-sm">
      <div className="flex items-center justify-between border-b px-5 py-4">
        <div>
          <p className="text-sm font-semibold text-foreground">Expense Trend</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Approved & paid expenses by month
          </p>
        </div>

        {/* Year selector */}
        {onYearChange && (
          <div className="flex items-center gap-1">
            <button
              onClick={() => onYearChange(year - 1)}
              className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground text-sm transition-colors"
            >
              ‹
            </button>
            <span className="w-12 text-center text-sm font-medium">{year}</span>
            <button
              onClick={() => onYearChange(year + 1)}
              disabled={year >= new Date().getFullYear()}
              className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground text-sm transition-colors disabled:opacity-40"
            >
              ›
            </button>
          </div>
        )}
      </div>

      <div className="p-5">
        {loading ? (
          <ChartSkeleton />
        ) : !hasData ? (
          <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">
            No expense data for {year}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 12, fill: '#94a3b8' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v: number) =>
                  v === 0 ? '0' : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v)
                }
                tick={{ fontSize: 11, fill: '#94a3b8' }}
                axisLine={false}
                tickLine={false}
                width={40}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: '#fef9f0' }} />

              <Bar dataKey="total" name="Expenses" shape={<RoundedBar />} maxBarSize={48}>
                {data.map((_, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={
                      index === currentMonth
                        ? '#d97706'   // brand amber for current month
                        : data[index].total === maxTotal
                        ? '#f59e0b'   // bright amber for peak
                        : '#fcd34d'   // light amber for rest
                    }
                    opacity={data[index].total === 0 ? 0.3 : 1}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Summary row */}
      {!loading && hasData && (
        <div className="grid grid-cols-3 divide-x border-t text-center">
          {[
            { label: 'Total', value: formatCurrency(data.reduce((s, d) => s + d.total, 0)) },
            { label: 'Monthly avg', value: formatCurrency(Math.round(data.filter(d=>d.total>0).reduce((s,d)=>s+d.total,0) / Math.max(1, data.filter(d=>d.total>0).length))) },
            { label: 'Transactions', value: data.reduce((s, d) => s + d.count, 0).toString() },
          ].map((item) => (
            <div key={item.label} className="py-3 px-2">
              <p className="text-xs text-muted-foreground">{item.label}</p>
              <p className="text-sm font-semibold text-foreground mt-0.5">{item.value}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
