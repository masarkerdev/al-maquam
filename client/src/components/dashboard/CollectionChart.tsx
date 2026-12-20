/**
 * Monthly collection trend — ComposedChart
 *   • Bars  : totalCollected (blue)
 *   • Line  : totalDue (slate, dashed)
 *   • Tooltip: BDT values + collection-rate %
 *   • Year selector (matches ExpenseChart API)
 */
import {
  ResponsiveContainer, ComposedChart, Bar, Line,
  XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts';
import { formatCurrency, toBengaliDigits } from '@/lib/utils';
import type { CollectionChartPoint } from '@/types/dashboard.types';

// ── Custom tooltip ────────────────────────────────────────────────────────────

function CustomTooltip({ active, payload, label }: {
  active?:  boolean;
  payload?: { name: string; value: number; color: string }[];
  label?:   string;
}) {
  if (!active || !payload?.length) return null;
  const collected   = payload.find((p) => p.name === 'আদায়');
  const due         = payload.find((p) => p.name === 'বিল');
  const dueVal      = due?.value ?? 0;
  const collVal     = collected?.value ?? 0;
  const outstanding = Math.max(0, dueVal - collVal);
  const rate = dueVal ? Math.round((collVal / dueVal) * 100) : 0;

  return (
    <div className="rounded-lg border bg-popover px-4 py-3 shadow-lg text-sm min-w-[160px]">
      <p className="mb-2 font-semibold text-foreground">{label}</p>
      {due && (
        <p className="text-muted-foreground text-xs">
          বিল: <span className="font-medium text-foreground">{formatCurrency(dueVal)}</span>
        </p>
      )}
      {collected && (
        <p className="text-blue-600 text-xs">
          আদায়: <span className="font-semibold">{formatCurrency(collVal)}</span>
        </p>
      )}
      {dueVal > 0 && (
        <p className="text-amber-600 text-xs">
          বকেয়া: <span className="font-semibold">{formatCurrency(outstanding)}</span>
        </p>
      )}
      {dueVal > 0 && (
        <div className="mt-2 border-t pt-1.5">
          <p className="text-xs text-muted-foreground">
            হার:{' '}
            <span className={rate >= 75 ? 'font-semibold text-emerald-600' : rate >= 50 ? 'font-semibold text-amber-600' : 'font-semibold text-red-500'}>
              {toBengaliDigits(rate)}%
            </span>
          </p>
        </div>
      )}
    </div>
  );
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

function ChartSkeleton() {
  const heights = [60, 80, 45, 90, 70, 85, 55, 75, 65, 88, 72, 50];
  return (
    <div className="h-[260px] flex items-end gap-2 px-4 pb-4 pt-8">
      {heights.map((h, i) => (
        <div
          key={i}
          className="flex-1 rounded-sm bg-muted animate-pulse"
          style={{ height: `${h}%`, animationDelay: `${i * 40}ms` }}
        />
      ))}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface CollectionChartProps {
  data:          CollectionChartPoint[];
  loading:       boolean;
  year:          number;
  onYearChange?: (year: number) => void;
}

export function CollectionChart({ data, loading, year, onYearChange }: CollectionChartProps) {
  const hasData    = data.some((d) => d.totalDue > 0);
  const totalDue   = data.reduce((s, d) => s + d.totalDue,       0);
  const totalColl  = data.reduce((s, d) => s + d.totalCollected, 0);
  const totalOutstanding = Math.max(0, totalDue - totalColl);
  const overallRate = totalDue > 0 ? Math.round((totalColl / totalDue) * 100) : 0;

  return (
    <div className="rounded-xl border bg-card shadow-sm flex flex-col">

      {/* Header */}
      <div className="flex items-center justify-between border-b px-5 py-4 shrink-0">
        <div>
          <p className="text-sm font-semibold text-foreground">আদায়ের ধারা</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            মাসভিত্তিক আদায় বনাম বিল — {toBengaliDigits(year)}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Legend */}
          {!loading && hasData && (
            <div className="hidden sm:flex items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-blue-500" />
                আদায়
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-0 w-4 border-t-2 border-dashed border-slate-400" />
                বিল
              </span>
            </div>
          )}

          {/* Year selector */}
          {onYearChange && (
            <div className="flex items-center gap-0.5">
              <button
                onClick={() => onYearChange(year - 1)}
                className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground text-sm transition-colors"
              >
                ‹
              </button>
              <span className="w-12 text-center text-sm font-medium">{toBengaliDigits(year)}</span>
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
      </div>

      {/* Chart */}
      <div className="flex-1 p-5">
        {loading ? (
          <ChartSkeleton />
        ) : !hasData ? (
          <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">
            {toBengaliDigits(year)} সালের কোনো চাঁদার তথ্য নেই
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <ComposedChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 12, fill: '#94a3b8' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v: number) =>
                  v === 0 ? '০' : v >= 1000 ? `${toBengaliDigits((v / 1000).toFixed(0))}k` : toBengaliDigits(v)
                }
                tick={{ fontSize: 11, fill: '#94a3b8' }}
                axisLine={false}
                tickLine={false}
                width={38}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
              <Bar
                dataKey="totalCollected"
                name="আদায়"
                fill="#3b82f6"
                radius={[4, 4, 0, 0]}
                maxBarSize={44}
              />
              <Line
                dataKey="totalDue"
                name="বিল"
                stroke="#94a3b8"
                strokeWidth={2}
                strokeDasharray="5 3"
                dot={false}
                activeDot={{ r: 4, fill: '#94a3b8' }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Summary footer */}
      {!loading && hasData && (
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-x border-t text-center shrink-0">
          {[
            { label: 'মোট বিল',    value: formatCurrency(totalDue) },
            { label: 'আদায়',       value: formatCurrency(totalColl) },
            { label: 'বকেয়া',      value: formatCurrency(totalOutstanding), cls: totalOutstanding > 0 ? 'text-amber-600' : 'text-emerald-600' },
            {
              label: 'আদায়ের হার',
              value: `${toBengaliDigits(overallRate)}%`,
              cls: overallRate >= 75 ? 'text-emerald-600' : overallRate >= 50 ? 'text-amber-600' : 'text-red-500',
            },
          ].map((item) => (
            <div key={item.label} className="py-3 px-2">
              <p className="text-xs text-muted-foreground">{item.label}</p>
              <p className={`text-sm font-semibold mt-0.5 ${item.cls ?? 'text-foreground'}`}>
                {item.value}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
