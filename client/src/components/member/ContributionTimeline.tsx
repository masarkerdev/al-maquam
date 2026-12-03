/**
 * Visual contribution timeline — horizontal bar per month.
 * Colour-codes each period: PAID (green) / PARTIAL (amber) / PENDING (slate) / none (empty).
 *
 * Receives the full history + dues array; merges them into a 12-month grid
 * covering January → December of the current calendar year (auto-rolls each year).
 */
import { cn, formatCurrency, toBengaliDigits } from '@/lib/utils';
import { MONTH_NAMES_SHORT } from '@/lib/constants';
import { CheckCircle2, Clock, AlertTriangle, Minus } from 'lucide-react';
import type { MemberContribution } from '@/types/dashboard.types';

type SlotStatus = 'PAID' | 'PARTIAL' | 'PENDING' | 'WAIVED' | 'none';

interface Slot {
  year:       number;
  month:      number;
  label:      string;
  status:     SlotStatus;
  amountDue:  number;
  amountPaid: number;
}

const STATUS_BAR: Record<SlotStatus, string> = {
  PAID:    'bg-emerald-500',
  PARTIAL: 'bg-amber-400',
  PENDING: 'bg-red-500',
  WAIVED:  'bg-purple-300',
  none:    'bg-muted',
};

const STATUS_ICON: Record<SlotStatus, React.ElementType> = {
  PAID:    CheckCircle2,
  PARTIAL: AlertTriangle,
  PENDING: Clock,
  WAIVED:  CheckCircle2,
  none:    Minus,
};

const STATUS_TEXT: Record<SlotStatus, string> = {
  PAID:    'text-emerald-600',
  PARTIAL: 'text-amber-500',
  PENDING: 'text-red-500',
  WAIVED:  'text-purple-500',
  none:    'text-muted-foreground',
};

// Bengali label for tooltip
const SLOT_LABEL: Record<SlotStatus, string> = {
  PAID:    'পরিশোধিত',
  PARTIAL: 'আংশিক',
  PENDING: 'বাকি',
  WAIVED:  'মওকুফ',
  none:    'রেকর্ড নেই',
};

interface Props {
  history:  MemberContribution[];
  dues:     MemberContribution[];
  loading?: boolean;
}

function Skeleton() {
  return (
    <div className="grid grid-cols-6 gap-2 sm:grid-cols-12">
      {Array.from({ length: 12 }).map((_, i) => (
        <div key={i} className="space-y-1.5 animate-pulse" style={{ animationDelay: `${i * 50}ms` }}>
          <div className="h-16 rounded-lg bg-muted" />
          <div className="h-2.5 w-full rounded bg-muted mx-auto" />
        </div>
      ))}
    </div>
  );
}

export function ContributionTimeline({ history, dues, loading }: Props) {
  // Build a map of year-month → contribution
  const contribMap = new Map<string, MemberContribution>();
  [...history, ...dues].forEach(c => {
    contribMap.set(`${c.periodYear}-${c.periodMonth}`, c);
  });

  // Generate Jan → Dec of the current calendar year (auto-rolls every year)
  const now    = new Date();
  const year   = now.getFullYear();
  const slots: Slot[] = Array.from({ length: 12 }, (_, i) => {
    const month = i + 1;                 // 1 = Jan … 12 = Dec
    const key   = `${year}-${month}`;
    const c     = contribMap.get(key);

    return {
      year,
      month,
      label:      MONTH_NAMES_SHORT[i],
      status:     (c?.status ?? 'none') as SlotStatus,
      amountDue:  c?.amountDue  ?? 0,
      amountPaid: c?.amountPaid ?? 0,
    };
  });

  // Calculate max for relative bar heights
  const maxDue = Math.max(...slots.map(s => s.amountDue), 1);

  return (
    <div className="rounded-xl border bg-card shadow-sm">
      <div className="border-b px-5 py-4">
        <p className="text-sm font-semibold text-foreground">চাঁদার টাইমলাইন</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          জানু–ডিসে {toBengaliDigits(year)} — রঙে পেমেন্টের অবস্থা
        </p>
      </div>

      <div className="p-5">
        {loading ? (
          <Skeleton />
        ) : (
          <>
            {/* Bar grid */}
            <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
              {slots.map((slot, i) => {
                const Icon     = STATUS_ICON[slot.status];
                const barPct   = slot.amountDue > 0 ? (slot.amountPaid / slot.amountDue) * 100 : 0;
                const isNow    = slot.year === now.getFullYear() && slot.month === (now.getMonth() + 1);
                const fullPct  = slot.amountDue > 0
                  ? (slot.amountDue / maxDue) * 100
                  : 20; // minimum visual height

                return (
                  <div
                    key={`${slot.year}-${slot.month}`}
                    className="group flex flex-col items-center gap-1.5"
                    style={{ animationDelay: `${i * 40}ms` }}
                    title={slot.amountDue > 0
                      ? `${slot.label} ${toBengaliDigits(slot.year)}: ${SLOT_LABEL[slot.status]} — ${formatCurrency(slot.amountPaid)} / ${formatCurrency(slot.amountDue)}`
                      : `${slot.label} ${toBengaliDigits(slot.year)}: রেকর্ড নেই`
                    }
                  >
                    {/* Bar container */}
                    <div
                      className="relative w-full rounded-md overflow-hidden bg-muted"
                      style={{ height: 56 }}
                    >
                      {/* Background fill (how much due relative to max) */}
                      <div
                        className="absolute bottom-0 left-0 right-0 bg-muted-foreground/10 rounded-md"
                        style={{ height: `${fullPct}%` }}
                      />
                      {/* Paid fill */}
                      {slot.status !== 'none' && slot.amountDue > 0 && (
                        <div
                          className={cn(
                            'absolute bottom-0 left-0 right-0 rounded-md transition-all duration-700',
                            STATUS_BAR[slot.status],
                          )}
                          style={{
                            height: `${Math.max(8, (fullPct * (barPct / 100)))}%`,
                          }}
                        />
                      )}
                      {/* Status icon */}
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Icon className={cn('h-3.5 w-3.5', STATUS_TEXT[slot.status])} />
                      </div>
                      {/* Current-month ring */}
                      {isNow && (
                        <div className="absolute inset-0 rounded-md ring-2 ring-primary ring-offset-1" />
                      )}
                    </div>

                    {/* Month label (with 2-digit year, e.g. "জানু ২৬") */}
                    <span className={cn(
                      'text-[9px] font-semibold',
                      isNow ? 'text-primary' : 'text-muted-foreground',
                    )}>
                      {slot.label} {toBengaliDigits(String(slot.year).slice(-2))}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Legend */}
            <div className="mt-4 flex flex-wrap gap-3 text-xs text-muted-foreground justify-center">
              {([
                ['PAID',    'পরিশোধিত',  'bg-emerald-500'],
                ['PARTIAL', 'আংশিক',     'bg-amber-400'],
                ['PENDING', 'বাকি',      'bg-red-500'],
                ['none',    'রেকর্ড নেই', 'bg-muted'],
              ] as const).map(([, label, cls]) => (
                <span key={label} className="flex items-center gap-1.5">
                  <span className={cn('h-2.5 w-2.5 rounded-sm', cls)} />
                  {label}
                </span>
              ))}
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm border-2 border-primary bg-transparent" />
                বর্তমান
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
