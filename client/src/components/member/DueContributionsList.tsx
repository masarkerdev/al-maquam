/**
 * Due Contributions — PENDING and PARTIAL rows (monthly + special collections).
 * Shows period/collection name, amount owed, amount paid so far, outstanding, status.
 * Also surfaces a member's own submitted-but-unverified payment ("যাচাইয়ের অপেক্ষায়").
 */
import { useState } from 'react';
import { AlertCircle, Clock, AlertTriangle, CreditCard, Gift, Hourglass } from 'lucide-react';
import { cn, formatCurrency, toBengaliDigits } from '@/lib/utils';
import { MONTH_NAMES } from '@/lib/constants';
import type { MemberContribution } from '@/types/dashboard.types';
import { PaymentSubmitModal } from './PaymentSubmitModal';

// ── Helpers ────────────────────────────────────────────────────────────────────

function periodLabel(year: number, month: number) {
  return `${MONTH_NAMES[month - 1]} ${toBengaliDigits(year)}`;
}

/** Special collections show their title; monthly rows show the month/year. */
function itemLabel(c: MemberContribution) {
  if (c.type === 'SPECIAL' && c.title) return c.title;
  return periodLabel(c.periodYear, c.periodMonth);
}

/** The amount a member claimed when they submitted a payment (stored in the note). */
function claimedAmount(note?: string | null): number | null {
  if (!note) return null;
  const m = note.match(/Amount:\s*৳?\s*([\d,]+)/);
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ''));
  return Number.isFinite(n) && n > 0 ? n : null;
}

const STATUS_CONFIG = {
  PENDING: {
    badge: 'bg-slate-100 text-slate-600 border-slate-200',
    row:   'bg-slate-50/50',
    icon:  Clock,
    iconCls: 'text-slate-400',
    label: 'বাকি',
  },
  PARTIAL: {
    badge: 'bg-amber-100 text-amber-700 border-amber-200',
    row:   'bg-amber-50/30',
    icon:  AlertTriangle,
    iconCls: 'text-amber-500',
    label: 'আংশিক',
  },
} as const;

// ── Row ────────────────────────────────────────────────────────────────────────

function ContributionRow({ c, onPay }: { c: MemberContribution; onPay: () => void }) {
  const cfg        = STATUS_CONFIG[c.status as keyof typeof STATUS_CONFIG] ?? STATUS_CONFIG.PENDING;
  const Icon       = cfg.icon;
  const isSpecial  = c.type === 'SPECIAL';
  const isPending  = c.note?.includes('Member submitted payment') ?? false; // submitted, awaiting admin
  const claimed    = claimedAmount(c.note);
  const outstanding = c.amountDue - c.amountPaid;
  const paidPct    = c.amountDue > 0 ? (c.amountPaid / c.amountDue) * 100 : 0;

  return (
    <div className={cn(
      'grid grid-cols-[1fr_auto] gap-4 rounded-xl border px-4 py-4 transition-colors',
      isSpecial ? 'bg-primary/5 border-primary/20' : cfg.row,
    )}>
      <div className="space-y-2 min-w-0">
        {/* Label + status */}
        <div className="flex items-center gap-2 flex-wrap">
          {isSpecial
            ? <Gift className="h-3.5 w-3.5 shrink-0 text-primary" />
            : <Icon className={cn('h-3.5 w-3.5 shrink-0', cfg.iconCls)} />}
          <span className="font-semibold text-sm text-foreground truncate">
            {itemLabel(c)}
          </span>
          {isSpecial && (
            <span className="rounded-full border border-primary/30 bg-primary/10 text-primary px-2 py-0.5 text-[10px] font-semibold">
              বিশেষ
            </span>
          )}
          {isPending ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 text-amber-800 px-2 py-0.5 text-[10px] font-semibold">
              <Hourglass className="h-2.5 w-2.5" />যাচাইয়ের অপেক্ষায়
            </span>
          ) : (
            <span className={cn(
              'rounded-full border px-2 py-0.5 text-[10px] font-semibold',
              cfg.badge,
            )}>
              {cfg.label}
            </span>
          )}
        </div>

        {/* Pending submission banner — shows the amount the member submitted */}
        {isPending && claimed != null && (
          <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
            আপনি <span className="font-bold">{formatCurrency(claimed)}</span> জমা দিয়েছেন ✓ —
            অ্যাডমিন যাচাই করলে পরিশোধিত হিসেবে দেখা যাবে।
          </div>
        )}

        {/* Progress bar (only for a real PARTIAL that is NOT a pending submission) */}
        {c.status === 'PARTIAL' && !isPending && (
          <div className="flex items-center gap-2">
            <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full bg-amber-500 transition-all duration-500"
                style={{ width: `${paidPct}%` }}
              />
            </div>
            <span className="text-[11px] text-muted-foreground shrink-0">
              {toBengaliDigits(paidPct.toFixed(0))}%
            </span>
          </div>
        )}

        {/* Amount detail */}
        <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-muted-foreground">
          {c.amountPaid > 0 && (
            <span>
              পরিশোধিত: <span className="font-medium text-emerald-600">
                {formatCurrency(c.amountPaid)}
              </span>
            </span>
          )}
          <span>
            প্রাপ্য: <span className="font-medium text-foreground">
              {formatCurrency(c.amountDue)}
            </span>
          </span>
        </div>
      </div>

      {/* Outstanding + Pay button */}
      <div className="flex flex-col items-end justify-center shrink-0 gap-2">
        <div className="text-right">
          <p className="text-base font-bold text-amber-700">
            {formatCurrency(outstanding)}
          </p>
          <p className="text-[10px] text-muted-foreground">বকেয়া</p>
        </div>
        <button
          onClick={onPay}
          className="flex items-center gap-1 rounded-lg bg-primary text-primary-foreground px-3 py-1.5 text-xs font-semibold hover:bg-primary/90 transition-colors"
        >
          <CreditCard className="h-3 w-3" />{isPending ? 'পুনরায় জমা' : 'এখন দিন'}
        </button>
      </div>
    </div>
  );
}

// ── Skeleton ───────────────────────────────────────────────────────────────────

function Skeleton() {
  return (
    <div className="space-y-3">
      {[1,2,3].map(i => (
        <div key={i} className="h-20 rounded-xl border bg-muted/30 animate-pulse"
             style={{ animationDelay: `${i * 100}ms` }} />
      ))}
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

interface Props {
  dues:      MemberContribution[];
  loading?:  boolean;
}

export function DueContributionsList({ dues, loading, onSuccess }: Props & { onSuccess?: () => void }) {
  const [payItem, setPayItem] = useState<MemberContribution | null>(null);
  const totalOutstanding = dues.reduce(
    (sum, c) => sum + (c.amountDue - c.amountPaid), 0
  );

  return (
    <div className="rounded-xl border bg-card shadow-sm flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b px-5 py-4">
        <div className="flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-amber-500" />
          <p className="text-sm font-semibold text-foreground">বকেয়া চাঁদা</p>
        </div>
        {!loading && dues.length > 0 && (
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
            {toBengaliDigits(dues.length)}টি বাকি
          </span>
        )}
      </div>

      <div className="flex-1 p-5">
        {loading ? (
          <Skeleton />
        ) : dues.length === 0 ? (
          /* All clear */
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100">
              <svg className="h-7 w-7 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-sm font-semibold text-foreground">সব বকেয়া পরিশোধ!</p>
            <p className="mt-1 text-xs text-muted-foreground">
              আপনার কোনো বকেয়া চাঁদা নেই।
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {dues.map(c => <ContributionRow key={c.id} c={c} onPay={() => setPayItem(c)} />)}

            {/* Total outstanding */}
            <div className="mt-2 flex items-center justify-between rounded-xl bg-amber-50 border border-amber-200 px-4 py-3">
              <p className="text-sm font-semibold text-amber-800">মোট বকেয়া</p>
              <p className="text-base font-bold text-amber-700">
                {formatCurrency(totalOutstanding)}
              </p>
            </div>
          </div>
        )}
      </div>
      {payItem && <PaymentSubmitModal contribution={payItem} onClose={() => setPayItem(null)} onSuccess={() => { setPayItem(null); onSuccess?.(); }} />}
    </div>
  );
}
