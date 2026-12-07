import { Layers, TrendingUp, TrendingDown } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import type { MemberDashboardData } from '@/types/dashboard.types';

const STATUS: Record<string, string> = { FUNDING: 'তহবিল সংগ্রহ', ACTIVE: 'সক্রিয়', CLOSED: 'বন্ধ' };
const SETTLE_MODE: Record<string, string> = { CASH: 'নগদ ফেরত', SAVINGS: 'সঞ্চয়ে যোগ', REINVEST: 'পুনঃবিনিয়োগ' };

export function MyShareProjectsCard({ projects, settlements }: {
  projects?: MemberDashboardData['shareProjects'];
  settlements?: MemberDashboardData['shareSettlements'];
}) {
  const hasProjects = projects && projects.length > 0;
  const hasSettlements = settlements && settlements.length > 0;
  if (!hasProjects && !hasSettlements) return null;

  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <div className="flex items-center gap-2 border-b bg-muted/40 px-5 py-3">
        <Layers className="h-5 w-5 text-primary" />
        <h3 className="text-sm font-semibold">আমার শেয়ার প্রজেক্ট</h3>
      </div>
      <div className="divide-y">
        {(projects ?? []).map(p => {
          const gainPos = p.gain >= 0;
          return (
            <div key={p.projectId} className="p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold">{p.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {p.units} শেয়ার · {STATUS[p.status] ?? p.status}
                    {p.due > 0 && <span className="text-amber-600"> · বকেয়া {formatCurrency(p.due)}</span>}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                  {p.ownershipPercent.toFixed(2)}%
                </span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-muted/40 border p-2">
                  <p className="text-[10px] text-muted-foreground">পরিশোধিত</p>
                  <p className="text-sm font-bold">{formatCurrency(p.amountPaid)}</p>
                </div>
                <div className="rounded-lg bg-muted/40 border p-2">
                  <p className="text-[10px] text-muted-foreground">বর্তমান মূল্য</p>
                  <p className="text-sm font-bold text-primary">{formatCurrency(p.currentValue)}</p>
                </div>
                <div className="rounded-lg bg-muted/40 border p-2">
                  <p className="text-[10px] text-muted-foreground">লাভ/ক্ষতি</p>
                  <p className={`flex items-center justify-center gap-0.5 text-sm font-bold ${gainPos ? 'text-emerald-600' : 'text-red-600'}`}>
                    {gainPos ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                    {formatCurrency(Math.abs(p.gain))}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {hasSettlements && (
        <div className="border-t">
          <p className="px-5 pt-3 text-xs font-semibold text-muted-foreground">নিষ্পত্তি / প্রাপ্তি</p>
          <div className="divide-y">
            {settlements!.map((s, i) => (
              <div key={i} className="flex items-center justify-between px-5 py-2.5 text-sm">
                <span className="min-w-0">
                  <span className="font-medium">{s.projectTitle}</span>
                  <span className="ml-1 text-[11px] text-muted-foreground">
                    · {s.asOfDate} · {SETTLE_MODE[s.mode] ?? s.mode} · লাভ {formatCurrency(s.profit)}
                  </span>
                </span>
                <span className="shrink-0 font-semibold text-emerald-600">{formatCurrency(s.payout)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
