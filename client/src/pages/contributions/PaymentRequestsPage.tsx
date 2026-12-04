import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock, CreditCard, Phone, Calendar, Gift, XCircle } from 'lucide-react';
import { apiClient } from '@/api/client';
import { formatCurrency, formatDate, toBengaliDigits } from '@/lib/utils';
import { MONTH_NAMES } from '@/lib/constants';

interface PendingPayment {
  id: string;
  periodYear: number;
  periodMonth: number;
  type?: 'MONTHLY' | 'SPECIAL';
  title?: string;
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

function periodLabel(p: PendingPayment) {
  if (p.type === 'SPECIAL' && p.title) return p.title;
  return `${MONTH_NAMES[p.periodMonth-1]} ${toBengaliDigits(p.periodYear)}`;
}

/** The amount the member claimed to have paid — stored in the note by submitPayment. */
function claimedAmount(note?: string | null): number | null {
  if (!note) return null;
  const m = note.match(/Amount:\s*৳?\s*([\d,]+)/);
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ''));
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Member's claimed amount, falling back to full outstanding if not found. */
function claimOf(p: PendingPayment): number {
  return claimedAmount(p.note) ?? (p.amountDue - p.amountPaid);
}

// ── Verify Modal ──────────────────────────────────────────────────────────────
function VerifyModal({ payment, onClose, onSuccess }: {
  payment: PendingPayment;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const remaining = payment.amountDue - payment.amountPaid;
  const claimed   = claimOf(payment);
  const [amount, setAmount]   = useState(claimed);     // default to what the member claimed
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
      setError(msg ?? 'পেমেন্ট যাচাই ব্যর্থ হয়েছে');
    } finally { setLoading(false); }
  };

  const inputCls = "w-full h-9 rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-2xl bg-card shadow-xl animate-fade-in">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">যাচাই ও অনুমোদন</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xl">✕</button>
        </div>
        <div className="p-6 space-y-4">
          {/* Member info */}
          <div className="rounded-xl bg-muted/30 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <p className="font-semibold">{payment.member.fullName}</p>
              <span className="text-xs font-mono text-muted-foreground">{payment.member.membershipNo}</span>
            </div>
            <p className="text-sm text-muted-foreground flex items-center gap-1.5">
              {payment.type === 'SPECIAL' && <Gift className="h-3.5 w-3.5 text-primary" />}
              {periodLabel(payment)}
            </p>
          </div>

          {/* Member submitted info */}
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-2">
            <p className="text-xs font-semibold text-amber-800 uppercase tracking-wide">⏳ সদস্য জমা দিয়েছে</p>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">মাধ্যম</span>
                <span className="font-medium">{payment.paymentMethod ?? '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">রেফারেন্স নম্বর</span>
                <span className="font-mono font-bold text-amber-800">{payment.referenceNo ?? '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">দাবিকৃত পরিমাণ</span>
                <span className="font-bold text-amber-800">{formatCurrency(claimed)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">মোট বকেয়া</span>
                <span className="font-medium">{formatCurrency(remaining)}</span>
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
            <label className="text-xs font-medium text-muted-foreground">পরিমাণ নিশ্চিত করুন (৳)</label>
            <input type="number" className={inputCls} value={amount} min="1" max={remaining}
              onChange={e => setAmount(Number(e.target.value))} />
            <p className="text-[11px] text-muted-foreground">
              সদস্য {formatCurrency(claimed)} দাবি করেছে। টাকা মিলিয়ে অঙ্কটা দরকারে বদলান — বাকিটা বকেয়া থাকবে।
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">পেমেন্ট মাধ্যম</label>
            <select className={inputCls} value={method} onChange={e => setMethod(e.target.value)}>
              <option value="CASH">নগদ</option>
              <option value="BANK">ব্যাংক ট্রান্সফার</option>
              <option value="MOBILE">মোবাইল ব্যাংকিং (বিকাশ)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">রেফারেন্স নম্বর</label>
            <input className={inputCls} value={refNo} onChange={e => setRefNo(e.target.value)} />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">অ্যাডমিন নোট (ঐচ্ছিক)</label>
            <input className={inputCls} placeholder="যাচাই করেছেন..." value={note} onChange={e => setNote(e.target.value)} />
          </div>

          <div className="flex gap-3 pt-2">
            <button onClick={onClose}
              className="flex-1 rounded-xl border py-2.5 text-sm font-medium hover:bg-muted">
              বাতিল
            </button>
            <button onClick={handleVerify} disabled={loading}
              className="flex-1 rounded-xl bg-emerald-600 text-white py-2.5 text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60">
              {loading ? 'অনুমোদন হচ্ছে…' : '✓ যাচাই ও অনুমোদন'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Reject Modal ──────────────────────────────────────────────────────────────
function RejectModal({ payment, onClose, onSuccess }: {
  payment: PendingPayment;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [reason, setReason]   = useState('');
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  const handleReject = async () => {
    setError('');
    setLoading(true);
    try {
      await apiClient.post(`/contributions/${payment.id}/reject-payment`, {
        reason: reason.trim() || undefined,
      });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      setError(msg ?? 'প্রত্যাখ্যান ব্যর্থ হয়েছে');
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-card shadow-xl animate-fade-in">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold text-red-700">পেমেন্ট প্রত্যাখ্যান</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xl">✕</button>
        </div>
        <div className="p-6 space-y-4">
          <div className="rounded-xl bg-muted/30 p-4 text-sm space-y-1">
            <p className="font-semibold">{payment.member.fullName}</p>
            <p className="text-muted-foreground">{payment.member.membershipNo} · {periodLabel(payment)}</p>
            <p className="text-muted-foreground">রেফারেন্স: <span className="font-mono">{payment.referenceNo ?? '—'}</span></p>
          </div>

          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700">
            প্রত্যাখ্যান করলে এই অনুরোধটি তালিকা থেকে সরে যাবে আর চাঁদাটি আগের অবস্থায় ফিরে যাবে (জমা হওয়া টাকা অক্ষত থাকবে)। সদস্য ইমেইলে জানতে পারবে।
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">কারণ (ঐচ্ছিক)</label>
            <textarea
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              rows={3}
              placeholder="যেমন: রেফারেন্স নম্বর মেলেনি / টাকা আসেনি"
              value={reason}
              onChange={e => setReason(e.target.value)}
            />
          </div>

          <div className="flex gap-3 pt-1">
            <button onClick={onClose}
              className="flex-1 rounded-xl border py-2.5 text-sm font-medium hover:bg-muted">
              বাতিল
            </button>
            <button onClick={handleReject} disabled={loading}
              className="flex-1 rounded-xl bg-red-600 text-white py-2.5 text-sm font-semibold hover:bg-red-700 disabled:opacity-60">
              {loading ? 'প্রক্রিয়াধীন…' : 'প্রত্যাখ্যান করুন'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export function PaymentRequestsPage() {
  const [selected,   setSelected]   = useState<PendingPayment | null>(null);
  const [rejectItem, setRejectItem] = useState<PendingPayment | null>(null);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['payment-requests'],
    queryFn: async () => {
      const { data } = await apiClient.get('/contributions', {
        params: { status: 'PARTIAL', limit: '50' },
      });
      // Only member-submitted claims awaiting verification (not admin-recorded partials)
      return (data.data as PendingPayment[]).filter(c => c.note?.includes('Member submitted payment'));
    },
    staleTime: 1000 * 30,
    refetchInterval: 1000 * 60,
  });

  const payments = data ?? [];
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['payment-requests'] });
    queryClient.invalidateQueries({ queryKey: ['contributions'] });
  };

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">পেমেন্ট অনুরোধ</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          সদস্যদের জমা দেওয়া পেমেন্ট যাচাইয়ের অপেক্ষায়
        </p>
      </div>

      {/* Summary */}
      {payments.length > 0 && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-5 py-4 flex items-center gap-3">
          <Clock className="h-5 w-5 text-amber-600 shrink-0" />
          <div>
            <p className="font-semibold text-amber-800">{toBengaliDigits(payments.length)}টি পেমেন্ট পর্যালোচনার অপেক্ষায়</p>
            <p className="text-sm text-amber-700">
              মোট দাবিকৃত: {formatCurrency(payments.reduce((s, p) => s + claimOf(p), 0))}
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
          <p className="font-semibold text-foreground">কোনো অপেক্ষমাণ পেমেন্ট অনুরোধ নেই</p>
          <p className="text-sm text-muted-foreground mt-1">সব পেমেন্ট যাচাই হয়ে গেছে</p>
        </div>
      ) : (
        <div className="space-y-3">
          {payments.map(p => {
            const claimed   = claimOf(p);
            const remaining = p.amountDue - p.amountPaid;
            return (
            <div key={p.id} className="rounded-xl border bg-card shadow-sm hover:shadow-md transition-all">
              <div className="p-5">
                {/* Header */}
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div>
                    <p className="font-semibold text-foreground">{p.member.fullName}</p>
                    <p className="text-xs font-mono text-muted-foreground">{p.member.membershipNo}</p>
                  </div>
                  <span className="rounded-full bg-amber-100 text-amber-700 px-2.5 py-0.5 text-xs font-semibold">
                    ⚡ পর্যালোচনা প্রয়োজন
                  </span>
                </div>

                {/* Details */}
                <div className="grid grid-cols-2 gap-3 text-sm mb-4">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    {p.type === 'SPECIAL' ? <Gift className="h-3.5 w-3.5 text-primary" /> : <Calendar className="h-3.5 w-3.5" />}
                    {periodLabel(p)}
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Phone className="h-3.5 w-3.5" />
                    {p.member.phone}
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <CreditCard className="h-3.5 w-3.5" />
                    {p.paymentMethod ?? 'অজানা'}
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-bold text-primary">{formatCurrency(claimed)}</span>
                    {remaining !== claimed && (
                      <p className="text-[10px] text-muted-foreground">মোট বকেয়া {formatCurrency(remaining)}</p>
                    )}
                  </div>
                </div>

                {/* Reference */}
                <div className="rounded-lg bg-slate-50 border px-3 py-2 mb-4">
                  <p className="text-xs text-muted-foreground mb-0.5">রেফারেন্স নম্বর</p>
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
                    <CheckCircle2 className="h-4 w-4" />যাচাই ও অনুমোদন
                  </button>
                  <button
                    onClick={() => setRejectItem(p)}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-red-300 bg-red-50 text-red-700 px-4 py-2.5 text-sm font-semibold hover:bg-red-100 transition-colors"
                  >
                    <XCircle className="h-4 w-4" />প্রত্যাখ্যান
                  </button>
                </div>

                <p className="text-xs text-muted-foreground mt-2 text-right">
                  জমা {formatDate(p.updatedAt)}
                </p>
              </div>
            </div>
          );})}
        </div>
      )}

      {selected && (
        <VerifyModal
          payment={selected}
          onClose={() => setSelected(null)}
          onSuccess={() => { refresh(); setSelected(null); }}
        />
      )}
      {rejectItem && (
        <RejectModal
          payment={rejectItem}
          onClose={() => setRejectItem(null)}
          onSuccess={() => { refresh(); setRejectItem(null); }}
        />
      )}
    </div>
  );
}
