/**
 * Payment history — last 12 PAID contributions.
 * Shows period, amount paid, payment date, method, and reference number.
 */
import { CheckCircle2, History, Banknote, Smartphone, Building2, CircleDot, Download } from 'lucide-react';
import { generateReceipt } from '@/utils/pdfExport';
import { cn, formatCurrency, formatDate } from '@/lib/utils';
import type { MemberContribution, PaymentMethod } from '@/types/dashboard.types';

// ── Month label helpers ────────────────────────────────────────────────────────

const MONTH_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

const METHOD_META: Record<PaymentMethod, { label: string; icon: React.ElementType; cls: string }> = {
  CASH:   { label: 'Cash',   icon: Banknote,    cls: 'bg-emerald-100 text-emerald-700' },
  BANK:   { label: 'Bank',   icon: Building2,   cls: 'bg-blue-100 text-blue-700'       },
  MOBILE: { label: 'Mobile', icon: Smartphone,  cls: 'bg-purple-100 text-purple-700'   },
  OTHER:  { label: 'Other',  icon: CircleDot,   cls: 'bg-slate-100 text-slate-600'     },
};

// ── Skeleton ───────────────────────────────────────────────────────────────────

function Skeleton() {
  return (
    <div className="divide-y">
      {[1,2,3,4,5].map(i => (
        <div key={i} className="flex items-center gap-4 py-3.5 animate-pulse"
             style={{ animationDelay: `${i * 80}ms` }}>
          <div className="h-9 w-9 rounded-full bg-muted shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-24 rounded bg-muted" />
            <div className="h-3 w-36 rounded bg-muted" />
          </div>
          <div className="h-4 w-20 rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}

// ── Payment row ────────────────────────────────────────────────────────────────

function PaymentRow({ c, index }: { c: MemberContribution; index: number }) {
  const method   = c.paymentMethod ? METHOD_META[c.paymentMethod] : METHOD_META.CASH;
  const MethodIcon = method.icon;
  const period   = `${MONTH_SHORT[c.periodMonth - 1]} ${c.periodYear}`;

  return (
    <div
      className="flex items-center gap-4 py-3.5 group hover:bg-muted/30 rounded-lg px-2 -mx-2 transition-colors"
      style={{ animationDelay: `${index * 50}ms` }}
    >
      {/* Icon */}
      <div className="relative shrink-0">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100">
          <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
        </div>
        {/* Method badge */}
        <div className={cn(
          'absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full text-[8px]',
          method.cls,
        )}>
          <MethodIcon className="h-2.5 w-2.5" />
        </div>
      </div>

      {/* Details */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground">{period}</p>
        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
          {c.paidAt && (
            <span className="text-xs text-muted-foreground">
              {formatDate(c.paidAt)}
            </span>
          )}
          <span className={cn(
            'rounded-full px-1.5 py-0.5 text-[10px] font-medium',
            method.cls,
          )}>
            {method.label}
          </span>
          {c.referenceNo && (
            <span className="text-[10px] font-mono text-muted-foreground">
              #{c.referenceNo}
            </span>
          )}
        </div>
      </div>

      {/* Amount + Receipt */}
      <div className="shrink-0 text-right flex flex-col items-end gap-1">
        <p className="text-sm font-bold text-emerald-700">
          {formatCurrency(Number(c.amountPaid))}
        </p>
        <button
          onClick={() => generateReceipt({
            receiptNo:     c.id.slice(0,8).toUpperCase(),
            date:          formatDate(c.paidAt ?? ''),
            memberName:    '',
            membershipNo:  '',
            period:        `${MONTH_SHORT[c.periodMonth-1]} ${c.periodYear}`,
            amount:        Number(c.amountPaid),
            paymentMethod: c.paymentMethod ?? 'CASH',
            referenceNo:   c.referenceNo,
          })}
          className="flex items-center gap-1 text-[10px] text-blue-600 hover:text-blue-800 font-medium"
        >
          <Download className="h-2.5 w-2.5" />Receipt
        </button>
      </div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

interface Props {
  history:  MemberContribution[];
  loading?: boolean;
}

export function PaymentHistory({ history, loading }: Props) {
  // Number() guard — amountPaid arrives as a string from the API (Prisma Decimal),
  // so a plain `+` would concatenate strings instead of adding numbers.
  const totalPaid = history.reduce((sum, c) => sum + Number(c.amountPaid), 0);

  return (
    <div className="rounded-xl border bg-card shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between border-b px-5 py-4">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-muted-foreground" />
          <p className="text-sm font-semibold text-foreground">Payment History</p>
        </div>
        {!loading && history.length > 0 && (
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground">
              Last {history.length} payments
            </span>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
              {formatCurrency(totalPaid)} total
            </span>
          </div>
        )}
      </div>

      <div className="px-5 py-4">
        {loading ? (
          <Skeleton />
        ) : history.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <History className="h-8 w-8 text-muted-foreground/30 mb-3" />
            <p className="text-sm font-medium text-foreground">No payments yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Your paid contribution history will appear here.
            </p>
          </div>
        ) : (
          <>
            <div className="divide-y">
              {history.map((c, i) => (
                <PaymentRow key={c.id} c={c} index={i} />
              ))}
            </div>

            {/* Footer total */}
            <div className="mt-4 flex items-center justify-between rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3">
              <p className="text-sm font-semibold text-emerald-800">
                Total paid ({history.length} months)
              </p>
              <p className="text-base font-bold text-emerald-700">
                {formatCurrency(totalPaid)}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
