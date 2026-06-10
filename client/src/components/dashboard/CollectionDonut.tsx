/**
 * Donut chart showing PAID / PARTIAL / PENDING / WAIVED breakdown
 * for the current month's contributions.
 * Data source: ContributionMonthlyData.summary (already fetched by useCollectionChart).
 */
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import type { ContributionMonthlyData } from '@/types/dashboard.types';

interface Props {
  data?:    ContributionMonthlyData;
  loading?: boolean;
}

const STATUS_META = [
  { key: 'PAID',          label: 'Paid',          color: '#10b981' },
  { key: 'PARTIAL',       label: 'Partial',       color: '#f59e0b' },
  { key: 'PENDING',       label: 'Pending',       color: '#94a3b8' },
  { key: 'WAIVED',        label: 'Waived',        color: '#a78bfa' },
  { key: 'NOT_GENERATED', label: 'Not generated', color: '#e2e8f0' },
] as const;

function CustomTooltip({ active, payload }: { active?: boolean; payload?: { name: string; value: number }[] }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 shadow-lg text-xs">
      <p className="font-semibold">{payload[0].name}</p>
      <p className="text-muted-foreground">{payload[0].value} member{payload[0].value !== 1 ? 's' : ''}</p>
    </div>
  );
}

export function CollectionDonut({ data, loading }: Props) {
  const summary = data?.summary;
  const month   = data?.period.label ?? 'This month';

  const chartData = summary
    ? STATUS_META.map((s) => ({
        name:  s.label,
        value: summary[s.key as keyof typeof summary] as number,
        color: s.color,
      })).filter((d) => d.value > 0)
    : [];

  const total = summary?.totalMembers ?? 0;
  const paid  = summary?.PAID ?? 0;

  return (
    <div className="rounded-xl border bg-card shadow-sm">
      <div className="border-b px-5 py-4">
        <p className="text-sm font-semibold text-foreground">Contribution Status</p>
        <p className="text-xs text-muted-foreground mt-0.5">{month}</p>
      </div>

      <div className="p-5">
        {loading ? (
          <div className="flex flex-col items-center gap-4">
            <div className="h-36 w-36 rounded-full bg-muted animate-pulse" />
            <div className="w-full space-y-2">
              {[80, 60, 40].map((w, i) => (
                <div key={i} className="flex justify-between">
                  <div className="h-3 rounded bg-muted animate-pulse" style={{ width: `${w}%` }} />
                </div>
              ))}
            </div>
          </div>
        ) : total === 0 ? (
          <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
            No data yet
          </div>
        ) : (
          <>
            {/* Donut */}
            <div className="relative h-36 mx-auto max-w-[144px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius="60%"
                    outerRadius="85%"
                    dataKey="value"
                    paddingAngle={2}
                    strokeWidth={0}
                  >
                    {chartData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              {/* Centre label */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <p className="text-2xl font-bold text-foreground">
                  {total > 0 ? Math.round((paid / total) * 100) : 0}%
                </p>
                <p className="text-[10px] text-muted-foreground">Paid</p>
              </div>
            </div>

            {/* Legend */}
            <div className="mt-4 space-y-2">
              {STATUS_META.map((s) => {
                const val = summary?.[s.key as keyof typeof summary] as number ?? 0;
                if (val === 0) return null;
                return (
                  <div key={s.key} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="inline-block h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                      <span className="text-muted-foreground">{s.label}</span>
                    </div>
                    <span className="font-semibold text-foreground">
                      {val} <span className="font-normal text-muted-foreground">/ {total}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
