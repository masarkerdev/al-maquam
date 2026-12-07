import { PieChart, TrendingUp, TrendingDown } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import type { MemberDashboardData } from '@/types/dashboard.types';

export function MyShareCard({ equity }: { equity?: MemberDashboardData['equity'] }) {
  if (!equity) return null;
  const { capital, sharePercent, shareOfGain, currentValue, fund } = equity;
  const gainPositive = shareOfGain >= 0;

  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <div className="flex items-center justify-between bg-slate-900 px-5 py-4 text-white">
        <div className="flex items-center gap-2">
          <PieChart className="h-5 w-5 text-amber-400" />
          <h3 className="text-sm font-semibold">আমার অংশীদারিত্ব</h3>
        </div>
        <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">
          শেয়ার {sharePercent.toFixed(2)}%
        </span>
      </div>

      <div className="p-5">
        <p className="text-xs text-muted-foreground">আমার বর্তমান সম্পদমূল্য</p>
        <p className="mt-1 text-3xl font-bold text-primary">{formatCurrency(currentValue)}</p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-muted/40 border p-3">
            <p className="text-[11px] text-muted-foreground">মোট জমা</p>
            <p className="mt-1 text-base font-bold">{formatCurrency(capital)}</p>
          </div>
          <div className="rounded-xl bg-muted/40 border p-3">
            <p className="text-[11px] text-muted-foreground">অর্জিত মুনাফা</p>
            <p className={`mt-1 flex items-center gap-1 text-base font-bold ${gainPositive ? 'text-emerald-600' : 'text-red-600'}`}>
              {gainPositive ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
              {formatCurrency(Math.abs(shareOfGain))}
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-dashed p-3 text-xs text-muted-foreground">
          সমিতির মোট সম্পদমূল্য এখন <span className="font-semibold text-foreground">{formatCurrency(fund.totalCurrentValue)}</span>
          {fund.totalGain !== 0 && (
            <> (বিনিয়োগে {fund.totalGain >= 0 ? 'বৃদ্ধি' : 'হ্রাস'} {formatCurrency(Math.abs(fund.totalGain))})</>
          )}। আপনার জমার পরিমাণ ও সময় অনুযায়ী আপনার অংশ হিসাব করা হয়।
        </div>

        {equity.distributions.length > 0 && (
          <div className="mt-4">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-semibold text-muted-foreground">প্রাপ্ত মুনাফা বণ্টন</p>
              <p className="text-xs font-bold text-emerald-600">{formatCurrency(equity.totalDistributed)}</p>
            </div>
            <div className="divide-y rounded-xl border">
              {equity.distributions.map((d, i) => (
                <div key={i} className="flex items-center justify-between px-3 py-2 text-sm">
                  <span className="min-w-0">
                    <span className="font-medium">{d.title}</span>
                    <span className="ml-1 text-[11px] text-muted-foreground">
                      · {d.asOfDate} · {d.mode === 'PAYOUT' ? 'নগদ' : 'পুনঃবিনিয়োগ'}
                    </span>
                  </span>
                  <span className="shrink-0 font-semibold">{formatCurrency(d.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
