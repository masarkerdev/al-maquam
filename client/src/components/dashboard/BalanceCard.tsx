/**
 * Featured "Available Balance" card — visually dominant, placed last in the grid.
 * Shows net balance with a mini breakdown of income vs expenses.
 */
import { Wallet, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

interface BalanceCardProps {
  netBalance:    number;
  totalIncome:   number;
  totalExpenses: number;
  loading?:      boolean;
}

export function BalanceCard({ netBalance, totalIncome, totalExpenses, loading }: BalanceCardProps) {
  const isPositive = netBalance >= 0;

  return (
    <div className="relative overflow-hidden rounded-xl border-t-2 border-t-indigo-500 bg-card shadow-sm hover:shadow-md transition-all duration-200 group">
      {/* Subtle background glow */}
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-50/50 via-transparent to-transparent pointer-events-none" />

      <div className="relative p-5">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Available Balance
            </p>
            <p className={`mt-2 text-2xl font-bold ${isPositive ? 'text-indigo-700' : 'text-red-600'}`}>
              {loading ? '—' : formatCurrency(netBalance)}
            </p>

            {/* Mini income/expense breakdown */}
            {!loading && (
              <div className="mt-3 flex gap-4">
                <div className="flex items-center gap-1.5 text-xs">
                  <ArrowUpRight className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="text-muted-foreground">Income</span>
                  <span className="font-semibold text-foreground">
                    {formatCurrency(totalIncome)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs">
                  <ArrowDownRight className="h-3.5 w-3.5 text-red-400" />
                  <span className="text-muted-foreground">Spent</span>
                  <span className="font-semibold text-foreground">
                    {formatCurrency(totalExpenses)}
                  </span>
                </div>
              </div>
            )}

            {loading && (
              <div className="mt-3 flex gap-4">
                <div className="h-3 w-28 rounded bg-muted animate-pulse" />
                <div className="h-3 w-28 rounded bg-muted animate-pulse" />
              </div>
            )}
          </div>

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ml-3 bg-indigo-100 text-indigo-600 shadow-sm group-hover:scale-110 transition-transform duration-200">
            <Wallet className="h-5 w-5" />
          </div>
        </div>
      </div>
    </div>
  );
}
