import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, XCircle, Clock, CreditCard, Phone, Calendar } from 'lucide-react';
import { apiClient } from '@/api/client';
import { cn, formatCurrency, formatDate } from '@/lib/utils';

interface PendingPayment {
  id: string;
  periodYear: number;
  periodMonth: number;
  amountDue: number;
  amountPaid: number;
  paymentMethod?: string;
  referenceNo?: string;
  note?: string;
  updatedAt: string;
  member: {
    id: string;
    membershipNo: string;
    fullName: string;
    phone: string;
  };
}

const MONTH_NAMES = ['January','February','March','April','May','June',
  'July','August','September','October','November','December'];

// ── Verify Modal ──────────────────────────────────────────────────────────────
function VerifyModal({ payment, onClose, onSuccess }: {
  payment: PendingPayment;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [amount, setAmount]   = useState(payment.amountDue - payment.amountPaid);
  const [method, setMethod]   = useState(payment.paymentMethod ?? 'MOBILE');
  const [refNo,  setRefNo]    = useState(payment.referenceNo ?? '');
  const [note,   setNote]     = useState('');
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  const handleVerify = async () => {
    setError('');
    setLoading(true);
    try {
      await apiClient.post(`/contributions/${payment.id}/pay`, {
        amount,
        paymentMethod: method,
        referenceNo:   refNo || undefined,
        note:          note || undefined,
      });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      setError(msg ?? 'Failed to verify payment');
    } finally { setLoading(false); }
  };

  const inputCls = "w-full h-9 rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-2xl bg-card shadow-xl animate-fade-in">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">Verify & Approve Payment</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xl">✕</button>
        </div>
        <div className="p-6 space-y-4">
          {/* Member info */}
          <div className="rounded-xl bg-muted/30 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <p className="font-semibold">{payment.member.fullName}</p>
              <span className="text-xs font-mono text-muted-foreground">{payment.member.membershipNo}</span>
            </div>
            <p className="text-sm text-muted-foreground">
              {MONTH_NAMES[payment.periodMonth-1]} {payment.periodYear}
            </p>
          </div>

          {/* Member submitted info */}
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-2">
            <p className="text-xs font-semibold text-amber-800 uppercase tracking-wide">⏳ Member Submitted</p>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Method</span>
                <span className="font-medium">{payment.paymentMethod ?? '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Reference No</span>
                <span className="font-mono font-bold text-amber-800">{payment.referenceNo ?? '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Amount</span>
                <span className="font-bold">{formatCurrency(payment.amountDue - payment.amountPaid)}</span>
              </div>
            </div>
            {payment.note && (
              <p className="text-xs text-amber-700 pt-1 border-t border-amber-200">{payment.note}</p>
            )}
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Confirm Amount (BDT)</label>
            <input type="number" className={inputCls} value={amount}
              onChange={e => setAmount(Number(e.target.value))} />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Payment Method</label>
            <select className={inputCls} value={method} onChange={e => setMethod(e.target.value)}>
              <option value="CASH">Cash</option>
              <option value="BANK">Bank Transfer</option>
              <option value="MOBILE">Mobile Banking (bKash)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Reference No</label>
            <input className={inputCls} value={refNo} onChange={e => setRefNo(e.target.value)} />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Admin Note (optional)</label>
            <input className={inputCls} placeholder="Verified by..." value={note} onChange={e => setNote(e.target.value)} />
          </div>

          <div className="flex gap-3 pt-2">
            <button onClick={onClose}
              className="flex-1 rounded-xl border py-2.5 text-sm font-medium hover:bg-muted">
              Cancel
            </button>
            <button onClick={handleVerify} disabled={loading}
              className="flex-1 rounded-xl bg-emerald-600 text-white py-2.5 text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60">
              {loading ? 'Approving…' : '✓ Verify & Approve'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export function PaymentRequestsPage() {
  const [selected, setSelected] = useState<PendingPayment | null>(null);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['payment-requests'],
    queryFn: async () => {
      const { data } = await apiClient.get('/contributions', {
        params: { status: 'PARTIAL', limit: '50' },
      });
      // Filter only those submitted by members (have referenceNo)
      return (data.data as PendingPayment[]).filter(c => c.referenceNo);
    },
    staleTime: 1000 * 30,
    refetchInterval: 1000 * 60,
  });

  const payments = data ?? [];
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['payment-requests'] });

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Payment Requests</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Member submitted payments waiting for verification
        </p>
      </div>

      {/* Summary */}
      {payments.length > 0 && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-5 py-4 flex items-center gap-3">
          <Clock className="h-5 w-5 text-amber-600 shrink-0" />
          <div>
            <p className="font-semibold text-amber-800">{payments.length} payment{payments.length > 1 ? 's' : ''} waiting for review</p>
            <p className="text-sm text-amber-700">
              Total: {formatCurrency(payments.reduce((s, p) => s + p.amountDue - p.amountPaid, 0))}
            </p>
          </div>
        </div>
      )}

      {/* List */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({length:3}).map((_,i) => (
            <div key={i} className="h-32 rounded-xl border bg-muted animate-pulse" />
          ))}
        </div>
      ) : payments.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <CheckCircle2 className="h-12 w-12 text-emerald-400 mb-4" />
          <p className="font-semibold text-foreground">No pending payment requests</p>
          <p className="text-sm text-muted-foreground mt-1">All payments have been verified</p>
        </div>
      ) : (
        <div className="space-y-3">
          {payments.map(p => (
            <div key={p.id} className="rounded-xl border bg-card shadow-sm hover:shadow-md transition-all">
              <div className="p-5">
                {/* Header */}
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div>
                    <p className="font-semibold text-foreground">{p.member.fullName}</p>
                    <p className="text-xs font-mono text-muted-foreground">{p.member.membershipNo}</p>
                  </div>
                  <span className="rounded-full bg-amber-100 text-amber-700 px-2.5 py-0.5 text-xs font-semibold">
                    ⚡ Review Needed
                  </span>
                </div>

                {/* Details */}
                <div className="grid grid-cols-2 gap-3 text-sm mb-4">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5" />
                    {MONTH_NAMES[p.periodMonth-1]} {p.periodYear}
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Phone className="h-3.5 w-3.5" />
                    {p.member.phone}
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <CreditCard className="h-3.5 w-3.5" />
                    {p.paymentMethod ?? 'Unknown'}
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-bold text-primary">
                      {formatCurrency(p.amountDue - p.amountPaid)}
                    </span>
                  </div>
                </div>

                {/* Reference */}
                <div className="rounded-lg bg-slate-50 border px-3 py-2 mb-4">
                  <p className="text-xs text-muted-foreground mb-0.5">Reference No</p>
                  <p className="font-mono font-bold text-sm">{p.referenceNo}</p>
                </div>

                {/* Note */}
                {p.note && (
                  <p className="text-xs text-muted-foreground mb-4 italic">{p.note}</p>
                )}

                {/* Actions */}
                <div className="flex gap-2">
                  <button
                    onClick={() => setSelected(p)}
                    className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-emerald-600 text-white py-2.5 text-sm font-semibold hover:bg-emerald-700 transition-colors"
                  >
                    <CheckCircle2 className="h-4 w-4" />Verify & Approve
                  </button>
                </div>

                <p className="text-xs text-muted-foreground mt-2 text-right">
                  Submitted {formatDate(p.updatedAt)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <VerifyModal
          payment={selected}
          onClose={() => setSelected(null)}
          onSuccess={() => { refresh(); setSelected(null); }}
        />
      )}
    </div>
  );
}
