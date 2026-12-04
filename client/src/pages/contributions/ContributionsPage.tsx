import { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CreditCard, RefreshCw, CheckCircle2, Clock, Pencil, Trash2,
  Gift, ChevronDown, ChevronRight, Plus,
} from 'lucide-react';
import { apiClient } from '@/api/client';
import { cn, formatCurrency, formatDate, toBengaliDigits } from '@/lib/utils';
import { MONTH_NAMES, statusLabel } from '@/lib/constants';
import { useAuthStore } from '@/store/auth.store';

// ── Types ─────────────────────────────────────────────────────────────────────
interface Contribution {
  id: string;
  periodYear: number;
  periodMonth: number;
  type?: 'MONTHLY' | 'SPECIAL';
  title?: string;
  amountDue: number;
  amountPaid: number;
  status: 'PENDING' | 'PARTIAL' | 'PAID' | 'WAIVED';
  paidAt?: string;
  paymentMethod?: string;
  referenceNo?: string;
  note?: string;
  member: {
    id: string;
    membershipNo: string;
    fullName: string;
    phone: string;
  };
}

interface SpecialCollection {
  key: string;
  title: string;
  periodYear: number;
  periodMonth: number;
  label: string;
  perHead: number;
  memberCount: number;
  totalDue: number;
  totalCollected: number;
  totalOutstanding: number;
  collectionRate: number;
  byStatus: { PAID: number; PARTIAL: number; PENDING: number; WAIVED: number };
  entries: Contribution[];
}

// ── Helpers ─────────────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  PAID:    { cls: 'bg-emerald-100 text-emerald-700', icon: CheckCircle2, label: 'পরিশোধিত' },
  PARTIAL: { cls: 'bg-amber-100 text-amber-700',     icon: Clock,        label: 'আংশিক' },
  PENDING: { cls: 'bg-slate-100 text-slate-600',     icon: Clock,        label: 'বাকি' },
  WAIVED:  { cls: 'bg-purple-100 text-purple-700',   icon: CheckCircle2, label: 'মওকুফ' },
};

const remainingOf = (c: Contribution) => Math.max(0, c.amountDue - c.amountPaid);

function contribLabel(c: Pick<Contribution, 'type' | 'title' | 'periodMonth' | 'periodYear'>) {
  if (c.type === 'SPECIAL' && c.title) return c.title;
  return `${MONTH_NAMES[c.periodMonth - 1]} ${toBengaliDigits(c.periodYear)}`;
}

// ── Pay Modal ─────────────────────────────────────────────────────────────────
function PayModal({ contribution, onClose, onSuccess }: {
  contribution: Contribution;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const remaining = remainingOf(contribution);
  const [amount, setAmount]   = useState(remaining);
  const [method, setMethod]   = useState('CASH');
  const [refNo, setRefNo]     = useState('');
  const [note, setNote]       = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  const handlePay = async () => {
    setError('');
    setLoading(true);
    try {
      await apiClient.post(`/contributions/${contribution.id}/pay`, {
        amount,
        paymentMethod: method,
        referenceNo: refNo || undefined,
        note: note || undefined,
      });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      setError(msg ?? 'পেমেন্ট ব্যর্থ হয়েছে');
    } finally {
      setLoading(false);
    }
  };

  const inputCls = "w-full h-9 rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-card shadow-xl animate-fade-in">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">পেমেন্ট রেকর্ড</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xl">✕</button>
        </div>

        <div className="p-6 space-y-4">
          {/* Member info */}
          <div className="rounded-xl bg-muted/30 p-4 space-y-1">
            <p className="font-semibold">{contribution.member.fullName}</p>
            <p className="text-sm text-muted-foreground">{contribution.member.membershipNo}</p>
            <p className="text-sm text-muted-foreground">{contribLabel(contribution)}</p>
            <div className="flex justify-between text-sm pt-1">
              <span className="text-muted-foreground">বকেয়া</span>
              <span className="font-bold text-amber-700">{formatCurrency(remaining)}</span>
            </div>
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">পরিমাণ (৳) *</label>
            <input className={inputCls} type="number" min="1" max={remaining}
              value={amount} onChange={e => setAmount(Number(e.target.value))} />
            <p className="text-[11px] text-muted-foreground">
              পুরো টাকা না দিলে যতটুকু দিয়েছে ততটুকু বসান — বাকিটা বকেয়া থাকবে।
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">পেমেন্ট মাধ্যম</label>
            <select className={inputCls} value={method} onChange={e => setMethod(e.target.value)}>
              <option value="CASH">নগদ</option>
              <option value="BANK">ব্যাংক ট্রান্সফার</option>
              <option value="MOBILE">মোবাইল ব্যাংকিং</option>
              <option value="OTHER">অন্যান্য</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">রেফারেন্স নম্বর</label>
            <input className={inputCls} placeholder="ঐচ্ছিক"
              value={refNo} onChange={e => setRefNo(e.target.value)} />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">নোট</label>
            <input className={inputCls} placeholder="ঐচ্ছিক"
              value={note} onChange={e => setNote(e.target.value)} />
          </div>

          <div className="flex gap-3 pt-2">
            <button onClick={onClose}
              className="flex-1 rounded-lg border py-2 text-sm font-medium hover:bg-muted transition-colors">
              বাতিল
            </button>
            <button onClick={handlePay} disabled={loading || amount <= 0}
              className="flex-1 rounded-lg bg-primary text-primary-foreground py-2 text-sm font-semibold hover:bg-primary/90 disabled:opacity-60 transition-colors">
              {loading ? 'প্রসেস হচ্ছে…' : `${formatCurrency(amount)} দিন`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Edit Contribution Modal (fix a wrong amount) ──────────────────────────────
function EditContributionModal({ contribution, onClose, onSuccess }: {
  contribution: Contribution;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [amount, setAmount]   = useState(contribution.amountDue);
  const [paid,   setPaid]     = useState(contribution.amountPaid);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  const handleSave = async () => {
    setError('');
    if (amount <= 0) { setError('প্রাপ্য অঙ্ক ০ এর বেশি হতে হবে'); return; }
    if (paid < 0)    { setError('পরিশোধিত অঙ্ক ঋণাত্মক হতে পারে না'); return; }
    setLoading(true);
    try {
      await apiClient.patch(`/contributions/${contribution.id}`, { amountDue: amount, amountPaid: paid });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      setError(msg ?? 'সম্পাদনা ব্যর্থ হয়েছে');
    } finally { setLoading(false); }
  };

  const inputCls = "w-full h-10 rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-card shadow-xl animate-fade-in">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">চাঁদার অঙ্ক সম্পাদনা</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xl">✕</button>
        </div>
        <div className="p-6 space-y-4">
          {/* Member + period (read-only) */}
          <div className="rounded-xl bg-muted/30 p-4 space-y-1 text-sm">
            <p className="font-semibold">{contribution.member.fullName}</p>
            <p className="text-muted-foreground">{contribution.member.membershipNo}</p>
            <p className="text-muted-foreground">{contribLabel(contribution)}</p>
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">নির্ধারিত অঙ্ক (৳) *</label>
            <input type="number" min="1" className={inputCls}
              value={amount} onChange={e => setAmount(Number(e.target.value))} />
            <p className="text-[11px] text-muted-foreground">
              ভুল অঙ্ক দিয়ে তৈরি হয়ে থাকলে এখানে ঠিক করুন।
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">পরিশোধিত অঙ্ক (৳)</label>
            <input type="number" min="0" className={inputCls}
              value={paid} onChange={e => setPaid(Number(e.target.value))} />
            <p className="text-[11px] text-muted-foreground">
              ভুল করে বেশি/কম জমা হয়ে থাকলে আসল পরিশোধিত টাকা বসান — অবস্থা (বাকি/আংশিক/পরিশোধিত) আর বকেয়া নিজে থেকেই ঠিক হবে।
            </p>
          </div>

          <div className="flex gap-3 pt-1">
            <button onClick={onClose}
              className="flex-1 rounded-lg border py-2 text-sm font-medium hover:bg-muted">বাতিল</button>
            <button onClick={handleSave} disabled={loading}
              className="flex-1 rounded-lg bg-primary text-primary-foreground py-2 text-sm font-semibold hover:bg-primary/90 disabled:opacity-60">
              {loading ? 'সংরক্ষণ হচ্ছে…' : 'সংরক্ষণ করুন'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Generate Monthly Modal ─────────────────────────────────────────────────────
function GenerateModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const now = new Date();
  const [year,  setYear]  = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [amount, setAmount] = useState(5000);
  const [amountTouched, setAmountTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result,  setResult]  = useState<{ created: number; skipped: number; rate?: number } | null>(null);
  const [error,   setError]   = useState('');

  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const { data } = await apiClient.get('/settings');
      return data.data as { monthlyRate: number };
    },
  });
  useEffect(() => {
    if (settings?.monthlyRate && !amountTouched) setAmount(settings.monthlyRate);
  }, [settings, amountTouched]);

  const handleGenerate = async () => {
    setError('');
    setLoading(true);
    try {
      const { data } = await apiClient.post('/contributions/generate', { year, month, amountDue: amount });
      setResult(data.data);
      onSuccess();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      setError(msg ?? 'তৈরি ব্যর্থ হয়েছে');
    } finally {
      setLoading(false);
    }
  };

  const selectCls = "h-9 rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-card shadow-xl animate-fade-in">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">মাসিক চাঁদা তৈরি করুন</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xl">✕</button>
        </div>
        <div className="p-6 space-y-4">
          <p className="text-sm text-muted-foreground">
            প্রতি সক্রিয় সদস্যের জন্য নির্বাচিত মাসে {formatCurrency(amount || 0)} চাঁদা তৈরি হবে।
          </p>

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
          )}

          {result ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-center space-y-1">
              <CheckCircle2 className="h-8 w-8 text-emerald-600 mx-auto mb-2" />
              <p className="font-semibold text-emerald-800">তৈরি হয়েছে!</p>
              <p className="text-sm text-emerald-700">
                {toBengaliDigits(result.created)}টি তৈরি · {toBengaliDigits(result.skipped)}টি আগে থেকেই ছিল
                {result.rate ? ` · প্রতিজন ${formatCurrency(result.rate)}` : ''}
              </p>
              <button onClick={onClose} className="mt-3 w-full rounded-lg bg-emerald-600 text-white py-2 text-sm font-semibold hover:bg-emerald-700">
                সম্পন্ন
              </button>
            </div>
          ) : (
            <>
              <div className="flex gap-3">
                <div className="flex-1 space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">বছর</label>
                  <select className={selectCls + ' w-full'} value={year} onChange={e => setYear(Number(e.target.value))}>
                    {[now.getFullYear(), now.getFullYear() - 1].map(y => <option key={y} value={y}>{toBengaliDigits(y)}</option>)}
                  </select>
                </div>
                <div className="flex-1 space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">মাস</label>
                  <select className={selectCls + ' w-full'} value={month} onChange={e => setMonth(Number(e.target.value))}>
                    {MONTH_NAMES.map((n, i) => <option key={i+1} value={i+1}>{n}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">প্রতি সদস্যের পরিমাণ (৳)</label>
                <input
                  type="number" min="1" step="100"
                  className={selectCls + ' w-full'}
                  value={amount}
                  onChange={e => { setAmount(Number(e.target.value)); setAmountTouched(true); }}
                />
                <p className="text-[11px] text-muted-foreground">
                  ডিফল্ট আসে সেটিংস থেকে — বিশেষ মাসের জন্য বদলান।
                </p>
              </div>

              <div className="flex gap-3">
                <button onClick={onClose} className="flex-1 rounded-lg border py-2 text-sm font-medium hover:bg-muted">
                  বাতিল
                </button>
                <button onClick={handleGenerate} disabled={loading || amount <= 0}
                  className="flex-1 rounded-lg bg-primary text-primary-foreground py-2 text-sm font-semibold hover:bg-primary/90 disabled:opacity-60">
                  {loading ? 'তৈরি হচ্ছে…' : 'তৈরি করুন'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Generate Special Collection Modal ──────────────────────────────────────────
function GenerateSpecialModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const now = new Date();
  const [year,  setYear]  = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState(50000);
  const [loading, setLoading] = useState(false);
  const [result,  setResult]  = useState<{ created: number; skipped: number; amountDue?: number; title?: string } | null>(null);
  const [error,   setError]   = useState('');

  const handleGenerate = async () => {
    setError('');
    if (!title.trim()) { setError('সংগ্রহের একটি নাম দিন'); return; }
    if (amount <= 0)   { setError('জনপ্রতি পরিমাণ দিন'); return; }
    setLoading(true);
    try {
      const { data } = await apiClient.post('/contributions/generate-special', {
        year, month, title: title.trim(), amountDue: amount,
      });
      setResult(data.data);
      onSuccess();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      setError(msg ?? 'তৈরি ব্যর্থ হয়েছে');
    } finally {
      setLoading(false);
    }
  };

  const selectCls = "h-9 rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-card shadow-xl animate-fade-in">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Gift className="h-5 w-5 text-primary" /> বিশেষ সংগ্রহ তৈরি
          </h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xl">✕</button>
        </div>
        <div className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
          )}

          {result ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-center space-y-1">
              <CheckCircle2 className="h-8 w-8 text-emerald-600 mx-auto mb-2" />
              <p className="font-semibold text-emerald-800">"{result.title}" তৈরি হয়েছে!</p>
              <p className="text-sm text-emerald-700">
                {toBengaliDigits(result.created)}টি তৈরি · {toBengaliDigits(result.skipped)}টি আগে থেকেই ছিল
                {result.amountDue ? ` · জনপ্রতি ${formatCurrency(result.amountDue)}` : ''}
              </p>
              <button onClick={onClose} className="mt-3 w-full rounded-lg bg-emerald-600 text-white py-2 text-sm font-semibold hover:bg-emerald-700">
                সম্পন্ন
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">সংগ্রহের নাম *</label>
                <input className={selectCls + ' w-full'} placeholder="যেমন: ডিসেম্বর বিশেষ সংগ্রহ"
                  value={title} onChange={e => setTitle(e.target.value)} maxLength={120} />
              </div>

              <div className="flex gap-3">
                <div className="flex-1 space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">বছর</label>
                  <select className={selectCls + ' w-full'} value={year} onChange={e => setYear(Number(e.target.value))}>
                    {[now.getFullYear(), now.getFullYear() - 1].map(y => <option key={y} value={y}>{toBengaliDigits(y)}</option>)}
                  </select>
                </div>
                <div className="flex-1 space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">মাস</label>
                  <select className={selectCls + ' w-full'} value={month} onChange={e => setMonth(Number(e.target.value))}>
                    {MONTH_NAMES.map((n, i) => <option key={i+1} value={i+1}>{n}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">জনপ্রতি পরিমাণ (৳) *</label>
                <input type="number" min="1" step="100" className={selectCls + ' w-full'}
                  value={amount} onChange={e => setAmount(Number(e.target.value))} />
                <p className="text-[11px] text-muted-foreground">
                  প্রতি সক্রিয় সদস্যের জন্য এই অঙ্কে একটি বিশেষ চাঁদা তৈরি হবে (মাসিক চাঁদা আলাদা থাকবে)।
                </p>
              </div>

              <div className="flex gap-3">
                <button onClick={onClose} className="flex-1 rounded-lg border py-2 text-sm font-medium hover:bg-muted">
                  বাতিল
                </button>
                <button onClick={handleGenerate} disabled={loading || amount <= 0 || !title.trim()}
                  className="flex-1 rounded-lg bg-primary text-primary-foreground py-2 text-sm font-semibold hover:bg-primary/90 disabled:opacity-60">
                  {loading ? 'তৈরি হচ্ছে…' : 'তৈরি করুন'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Payment Detail Modal ───────────────────────────────────────────────────────
function PaymentDetailModal({ contribution, onClose, onPay, onEdit, onDelete, canEdit, canDelete }: {
  contribution: Contribution;
  onClose: () => void;
  onPay: () => void;
  onEdit: () => void;
  onDelete: () => void;
  canEdit: boolean;
  canDelete: boolean;
}) {
  const isPending = contribution.note?.includes('Member submitted payment');
  const canRemove = canDelete && contribution.status !== 'PAID';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-card shadow-xl animate-fade-in max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b px-6 py-4 sticky top-0 bg-card">
          <h2 className="text-lg font-semibold">চাঁদার বিস্তারিত</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xl">✕</button>
        </div>
        <div className="p-6 space-y-4">
          <div className="space-y-2 rounded-xl bg-muted/30 p-4">
            {[
              { label: 'সদস্য',      value: contribution.member.fullName },
              { label: contribution.type === 'SPECIAL' ? 'সংগ্রহ' : 'মাস', value: contribLabel(contribution) },
              { label: 'প্রাপ্য',     value: formatCurrency(contribution.amountDue) },
              { label: 'পরিশোধিত',  value: formatCurrency(contribution.amountPaid) },
              { label: 'বকেয়া',     value: formatCurrency(remainingOf(contribution)) },
              { label: 'অবস্থা',     value: statusLabel(contribution.status) },
              { label: 'মাধ্যম',     value: contribution.paymentMethod || '—' },
              { label: 'রেফারেন্স',  value: contribution.referenceNo || '—' },
            ].map(({ label, value }) => (
              <div key={label} className="flex justify-between text-sm">
                <span className="text-muted-foreground">{label}</span>
                <span className="font-medium">{value}</span>
              </div>
            ))}
          </div>

          {contribution.note && (
            <div className={cn(
              'rounded-xl border p-4 text-sm',
              isPending
                ? 'bg-amber-50 border-amber-200 text-amber-800'
                : 'bg-muted/30 border-border text-foreground'
            )}>
              <p className="font-semibold mb-1 text-xs uppercase tracking-wide">
                {isPending ? '⏳ সদস্য পেমেন্ট জমা দিয়েছে' : 'নোট'}
              </p>
              <p className="leading-relaxed">{contribution.note}</p>
            </div>
          )}

          {(contribution.status === 'PENDING' || contribution.status === 'PARTIAL') && (
            <button onClick={() => { onClose(); onPay(); }}
              className="w-full rounded-xl bg-primary text-primary-foreground py-2.5 text-sm font-semibold hover:bg-primary/90">
              ✓ যাচাই ও পেমেন্ট
            </button>
          )}

          {(canEdit || canRemove) && (
            <div className="flex gap-2 pt-1 border-t">
              {canEdit && (
                <button onClick={onEdit}
                  className="flex-1 mt-3 flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-sm font-medium hover:bg-muted">
                  <Pencil className="h-3.5 w-3.5" />অঙ্ক সম্পাদনা
                </button>
              )}
              {canRemove && (
                <button onClick={onDelete}
                  className="flex-1 mt-3 flex items-center justify-center gap-1.5 rounded-xl border border-red-300 bg-red-50 text-red-700 py-2.5 text-sm font-medium hover:bg-red-100">
                  <Trash2 className="h-3.5 w-3.5" />চাঁদা মুছুন
                </button>
              )}
            </div>
          )}

          <button onClick={onClose}
            className="w-full rounded-xl border py-2.5 text-sm font-medium hover:bg-muted">
            বন্ধ
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Shared action buttons for a row ────────────────────────────────────────────
function RowActions({ c, isApprover, isSuperAdmin, onPay, onEdit, onDelete }: {
  c: Contribution;
  isApprover: boolean;
  isSuperAdmin: boolean;
  onPay: (c: Contribution) => void;
  onEdit: (c: Contribution) => void;
  onDelete: (c: Contribution) => void;
}) {
  return (
    <div className="flex items-center justify-center gap-1" onClick={ev => ev.stopPropagation()}>
      {(c.status === 'PENDING' || c.status === 'PARTIAL') && (
        <button onClick={() => onPay(c)}
          className="rounded-lg bg-primary/10 text-primary px-3 py-1 text-xs font-semibold hover:bg-primary/20 transition-colors">
          দিন
        </button>
      )}
      {isApprover && (
        <button onClick={() => onEdit(c)} title="অঙ্ক সম্পাদনা"
          className="rounded-lg bg-slate-100 text-slate-700 p-1.5 hover:bg-slate-200 transition-colors">
          <Pencil className="h-3.5 w-3.5" />
        </button>
      )}
      {isSuperAdmin && c.status !== 'PAID' && (
        <button onClick={() => onDelete(c)} title="মুছুন"
          className="rounded-lg bg-red-50 text-red-600 p-1.5 hover:bg-red-100 transition-colors">
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      )}
      {c.status === 'PAID' && !isApprover && c.paidAt && (
        <span className="text-xs text-muted-foreground">{formatDate(c.paidAt)}</span>
      )}
    </div>
  );
}

// ── Reusable list (desktop table + mobile cards) ──────────────────────────────
function ContributionList({ items, showPeriod, isApprover, isSuperAdmin, onDetail, onPay, onEdit, onDelete }: {
  items: Contribution[];
  showPeriod: boolean;
  isApprover: boolean;
  isSuperAdmin: boolean;
  onDetail: (c: Contribution) => void;
  onPay: (c: Contribution) => void;
  onEdit: (c: Contribution) => void;
  onDelete: (c: Contribution) => void;
}) {
  return (
    <>
      {/* Mobile cards */}
      <div className="space-y-2 md:hidden">
        {items.map((c) => {
          const cfg = STATUS_CONFIG[c.status];
          const Icon = cfg.icon;
          return (
            <div key={c.id} onClick={() => onDetail(c)}
              className="rounded-xl border bg-card p-4 shadow-sm active:bg-muted/40">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium truncate">{c.member.fullName}</p>
                  <p className="text-xs text-muted-foreground font-mono">{c.member.membershipNo}</p>
                  {showPeriod && <p className="text-xs text-muted-foreground mt-0.5">{contribLabel(c)}</p>}
                </div>
                <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold whitespace-nowrap shrink-0', cfg.cls)}>
                  <Icon className="h-3 w-3" />{cfg.label}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-muted/40 py-1.5">
                  <p className="text-[10px] text-muted-foreground">প্রাপ্য</p>
                  <p className="text-xs font-semibold tabular-nums">{formatCurrency(c.amountDue)}</p>
                </div>
                <div className="rounded-lg bg-emerald-50 py-1.5">
                  <p className="text-[10px] text-muted-foreground">পরিশোধিত</p>
                  <p className="text-xs font-semibold tabular-nums text-emerald-700">{formatCurrency(c.amountPaid)}</p>
                </div>
                <div className="rounded-lg bg-amber-50 py-1.5">
                  <p className="text-[10px] text-muted-foreground">বকেয়া</p>
                  <p className="text-xs font-semibold tabular-nums text-amber-700">{formatCurrency(remainingOf(c))}</p>
                </div>
              </div>
              <div className="mt-3 flex justify-end">
                <RowActions c={c} isApprover={isApprover} isSuperAdmin={isSuperAdmin}
                  onPay={onPay} onEdit={onEdit} onDelete={onDelete} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop table */}
      <div className="hidden md:block rounded-xl border bg-card overflow-x-auto shadow-sm">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="bg-slate-800 text-white">
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide">সদস্য</th>
              {showPeriod && <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide">মাস</th>}
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide">প্রাপ্য</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide">পরিশোধিত</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide">বকেয়া</th>
              <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide">অবস্থা</th>
              <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide">অ্যাকশন</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {items.map((c, i) => {
              const cfg = STATUS_CONFIG[c.status];
              const Icon = cfg.icon;
              const remaining = remainingOf(c);
              return (
                <tr key={c.id} onClick={() => onDetail(c)}
                  className={cn('transition-colors hover:bg-muted/30 cursor-pointer', i % 2 === 0 ? 'bg-background' : 'bg-slate-50/50')}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{c.member.fullName}</p>
                    <p className="text-xs text-muted-foreground font-mono">{c.member.membershipNo}</p>
                  </td>
                  {showPeriod && (
                    <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{contribLabel(c)}</td>
                  )}
                  <td className="px-4 py-3 text-right tabular-nums font-medium whitespace-nowrap">
                    {formatCurrency(c.amountDue)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                    <span className={c.amountPaid > 0 ? 'text-emerald-700 font-semibold' : 'text-muted-foreground'}>
                      {formatCurrency(c.amountPaid)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                    <span className={remaining > 0 ? 'text-amber-700 font-semibold' : 'text-muted-foreground'}>
                      {formatCurrency(remaining)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold whitespace-nowrap', cfg.cls)}>
                      <Icon className="h-3 w-3" />{cfg.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <RowActions c={c} isApprover={isApprover} isSuperAdmin={isSuperAdmin}
                      onPay={onPay} onEdit={onEdit} onDelete={onDelete} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

// ── Special collection card ────────────────────────────────────────────────────
function SpecialCollectionCard({ col, expanded, onToggle, ...handlers }: {
  col: SpecialCollection;
  expanded: boolean;
  onToggle: () => void;
  isApprover: boolean;
  isSuperAdmin: boolean;
  onDetail: (c: Contribution) => void;
  onPay: (c: Contribution) => void;
  onEdit: (c: Contribution) => void;
  onDelete: (c: Contribution) => void;
}) {
  return (
    <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
      <button onClick={onToggle} className="w-full text-left p-4 hover:bg-muted/30 transition-colors">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2 min-w-0">
            {expanded ? <ChevronDown className="h-4 w-4 mt-1 shrink-0 text-muted-foreground" />
                      : <ChevronRight className="h-4 w-4 mt-1 shrink-0 text-muted-foreground" />}
            <div className="min-w-0">
              <p className="font-semibold truncate flex items-center gap-1.5">
                <Gift className="h-4 w-4 text-primary shrink-0" />{col.title}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {col.label} · জনপ্রতি {formatCurrency(col.perHead)} · {toBengaliDigits(col.memberCount)} জন
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="text-sm font-bold text-emerald-700 tabular-nums">{formatCurrency(col.totalCollected)}</p>
            <p className="text-[11px] text-amber-700">বকেয়া {formatCurrency(col.totalOutstanding)}</p>
          </div>
        </div>
        {/* progress */}
        <div className="mt-3 h-1.5 w-full rounded-full bg-muted overflow-hidden">
          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.min(100, col.collectionRate)}%` }} />
        </div>
        <p className="mt-1 text-[11px] text-muted-foreground text-right">
          আদায় {toBengaliDigits(col.collectionRate)}% · মোট প্রাপ্য {formatCurrency(col.totalDue)}
        </p>
      </button>

      {expanded && (
        <div className="border-t p-3">
          <ContributionList items={col.entries} showPeriod={false} {...handlers} />
        </div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export function ContributionsPage() {
  const now = new Date();
  const { user } = useAuthStore();
  const isApprover   = user?.role === 'SUPER_ADMIN' || user?.role === 'ACCOUNTANT';
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  const [tab,     setTab]     = useState<'MONTHLY' | 'SPECIAL'>('MONTHLY');
  const [year,    setYear]    = useState(now.getFullYear());
  const [month,   setMonth]   = useState(now.getMonth() + 1);
  const [status,  setStatus]  = useState('');
  const [page,    setPage]    = useState(1);
  const [showGen,     setShowGen]     = useState(false);
  const [showGenSpecial, setShowGenSpecial] = useState(false);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [payItem,    setPayItem]    = useState<Contribution | null>(null);
  const [detailItem, setDetailItem] = useState<Contribution | null>(null);
  const [editItem,   setEditItem]   = useState<Contribution | null>(null);
  const queryClient = useQueryClient();

  // Monthly list
  const { data, isLoading } = useQuery({
    queryKey: ['contributions', year, month, status, page],
    queryFn: async () => {
      const params: Record<string, string> = {
        page: String(page), limit: '15', year: String(year), month: String(month), type: 'MONTHLY',
      };
      if (status) params.status = status;
      const { data } = await apiClient.get('/contributions', { params });
      return data;
    },
    staleTime: 1000 * 60,
    enabled: tab === 'MONTHLY',
  });

  // Special collections (grouped)
  const { data: specialData, isLoading: specialLoading } = useQuery({
    queryKey: ['special-collections', year, month],
    queryFn: async () => {
      const { data } = await apiClient.get('/contributions/special-collections', {
        params: { year: String(year), month: String(month) },
      });
      return data.data as { collections: SpecialCollection[]; summary: { collections: number; totalDue: number; totalCollected: number; totalOutstanding: number } };
    },
    staleTime: 1000 * 60,
    enabled: tab === 'SPECIAL',
  });

  const contributions: Contribution[] = data?.data ?? [];
  const meta = data?.meta;
  const collections = specialData?.collections ?? [];
  const specialSummary = specialData?.summary;

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['contributions'] });
    queryClient.invalidateQueries({ queryKey: ['special-collections'] });
  };

  const handleDelete = async (c: Contribution) => {
    if (!confirm(`${c.member.fullName} এর "${contribLabel(c)}" চাঁদাটি মুছবেন?\n\nভুল করে তৈরি হলে মুছে আবার তৈরি করতে পারবেন।`)) return;
    try {
      await apiClient.delete(`/contributions/${c.id}`);
      refresh();
      setDetailItem(null);
    } catch (err: unknown) {
      alert((err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message ?? 'মুছতে ব্যর্থ হয়েছে');
    }
  };

  const listHandlers = {
    isApprover, isSuperAdmin,
    onDetail: (c: Contribution) => setDetailItem(c),
    onPay:    (c: Contribution) => setPayItem(c),
    onEdit:   (c: Contribution) => setEditItem(c),
    onDelete: handleDelete,
  };

  // Monthly summary counts
  const paid    = contributions.filter(c => c.status === 'PAID').length;
  const partial = contributions.filter(c => c.status === 'PARTIAL').length;
  const pending = contributions.filter(c => c.status === 'PENDING').length;

  const selectCls = "h-9 rounded-xl border bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring";
  const tabCls = (active: boolean) => cn(
    'px-4 py-2 text-sm font-semibold rounded-xl transition-colors',
    active ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted text-muted-foreground hover:bg-muted/70',
  );

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">চাঁদা</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">{MONTH_NAMES[month-1]} {toBengaliDigits(year)}</p>
        </div>
        <div className="flex gap-2">
          {tab === 'MONTHLY' ? (
            <button onClick={() => setShowGen(true)}
              className="flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-2.5 text-sm font-semibold hover:bg-primary/90 shadow-sm">
              <RefreshCw className="h-4 w-4" />তৈরি করুন
            </button>
          ) : isApprover && (
            <button onClick={() => setShowGenSpecial(true)}
              className="flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-2.5 text-sm font-semibold hover:bg-primary/90 shadow-sm">
              <Plus className="h-4 w-4" />বিশেষ সংগ্রহ তৈরি
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        <button className={tabCls(tab === 'MONTHLY')} onClick={() => setTab('MONTHLY')}>মাসিক চাঁদা</button>
        <button className={tabCls(tab === 'SPECIAL')} onClick={() => setTab('SPECIAL')}>
          <span className="inline-flex items-center gap-1.5"><Gift className="h-3.5 w-3.5" />বিশেষ সংগ্রহ</span>
        </button>
      </div>

      {/* Period filters (shared) */}
      <div className="flex flex-wrap gap-3">
        <select className={selectCls} value={year} onChange={e => { setYear(Number(e.target.value)); setPage(1); }}>
          {[now.getFullYear(), now.getFullYear()-1, now.getFullYear()-2].map(y => <option key={y} value={y}>{toBengaliDigits(y)}</option>)}
        </select>
        <select className={selectCls} value={month} onChange={e => { setMonth(Number(e.target.value)); setPage(1); }}>
          {MONTH_NAMES.map((n,i) => <option key={i+1} value={i+1}>{n}</option>)}
        </select>
        {tab === 'MONTHLY' && (
          <select className={selectCls} value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
            <option value="">সব অবস্থা</option>
            <option value="PAID">পরিশোধিত</option>
            <option value="PARTIAL">আংশিক</option>
            <option value="PENDING">বাকি</option>
            <option value="WAIVED">মওকুফ</option>
          </select>
        )}
      </div>

      {/* ── MONTHLY TAB ── */}
      {tab === 'MONTHLY' && (
        <>
          {contributions.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'পরিশোধিত', count: paid,    cls: 'bg-emerald-100 text-emerald-700' },
                { label: 'আংশিক',    count: partial, cls: 'bg-amber-100 text-amber-700' },
                { label: 'বাকি',     count: pending, cls: 'bg-slate-100 text-slate-600' },
              ].map(p => (
                <span key={p.label} className={cn('rounded-full px-3 py-1 text-xs font-semibold', p.cls)}>
                  {p.label}: {toBengaliDigits(p.count)}
                </span>
              ))}
              <span className="ml-auto text-xs text-muted-foreground italic hidden sm:inline">
                💡 সারিতে ট্যাপ করে বিস্তারিত, অঙ্ক সম্পাদনা বা মুছে ফেলা যায়
              </span>
            </div>
          )}

          {isLoading ? (
            <div className="space-y-2">
              {Array.from({length:8}).map((_,i) => <div key={i} className="h-16 rounded-xl border bg-muted animate-pulse" />)}
            </div>
          ) : contributions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <CreditCard className="h-12 w-12 text-muted-foreground/30 mb-4" />
              <p className="font-semibold">কোনো চাঁদা পাওয়া যায়নি</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {MONTH_NAMES[month-1]} {toBengaliDigits(year)} এর জন্য চাঁদা তৈরি করতে "তৈরি করুন" চাপুন
              </p>
              <button onClick={() => setShowGen(true)}
                className="mt-4 rounded-xl bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold hover:bg-primary/90">
                এখন তৈরি করুন
              </button>
            </div>
          ) : (
            <>
              <ContributionList items={contributions} showPeriod {...listHandlers} />
              {meta && meta.totalPages > 1 && (
                <div className="flex items-center justify-center gap-2">
                  <button disabled={page===1} onClick={()=>setPage(p=>p-1)}
                    className="rounded-lg border px-3 py-1.5 text-sm disabled:opacity-40 hover:bg-muted">← আগে</button>
                  <span className="text-sm text-muted-foreground">পৃষ্ঠা {toBengaliDigits(meta.page)} / {toBengaliDigits(meta.totalPages)}</span>
                  <button disabled={page===meta.totalPages} onClick={()=>setPage(p=>p+1)}
                    className="rounded-lg border px-3 py-1.5 text-sm disabled:opacity-40 hover:bg-muted">পরে →</button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* ── SPECIAL TAB ── */}
      {tab === 'SPECIAL' && (
        <>
          {specialSummary && collections.length > 0 && (
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <div className="rounded-xl border bg-card p-3 text-center">
                <p className="text-[11px] text-muted-foreground">মোট প্রাপ্য</p>
                <p className="text-sm sm:text-base font-bold tabular-nums">{formatCurrency(specialSummary.totalDue)}</p>
              </div>
              <div className="rounded-xl border bg-emerald-50 p-3 text-center">
                <p className="text-[11px] text-muted-foreground">আদায়</p>
                <p className="text-sm sm:text-base font-bold tabular-nums text-emerald-700">{formatCurrency(specialSummary.totalCollected)}</p>
              </div>
              <div className="rounded-xl border bg-amber-50 p-3 text-center">
                <p className="text-[11px] text-muted-foreground">বকেয়া</p>
                <p className="text-sm sm:text-base font-bold tabular-nums text-amber-700">{formatCurrency(specialSummary.totalOutstanding)}</p>
              </div>
            </div>
          )}

          {specialLoading ? (
            <div className="space-y-2">
              {Array.from({length:3}).map((_,i) => <div key={i} className="h-24 rounded-xl border bg-muted animate-pulse" />)}
            </div>
          ) : collections.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <Gift className="h-12 w-12 text-muted-foreground/30 mb-4" />
              <p className="font-semibold">এই মাসে কোনো বিশেষ সংগ্রহ নেই</p>
              <p className="mt-1 text-sm text-muted-foreground">
                মাসিক চাঁদা বাদে আলাদা টাকা তুলতে একটি বিশেষ সংগ্রহ তৈরি করুন (যেমন ঈদ ফান্ড)।
              </p>
              {isApprover && (
                <button onClick={() => setShowGenSpecial(true)}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold hover:bg-primary/90">
                  <Plus className="h-4 w-4" />বিশেষ সংগ্রহ তৈরি
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {collections.map((col) => (
                <SpecialCollectionCard
                  key={col.key}
                  col={col}
                  expanded={expandedKey === col.key}
                  onToggle={() => setExpandedKey(expandedKey === col.key ? null : col.key)}
                  {...listHandlers}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Modals */}
      {showGen && <GenerateModal onClose={()=>setShowGen(false)} onSuccess={refresh} />}
      {showGenSpecial && <GenerateSpecialModal onClose={()=>setShowGenSpecial(false)} onSuccess={refresh} />}
      {payItem    && <PayModal contribution={payItem} onClose={()=>setPayItem(null)} onSuccess={refresh} />}
      {editItem   && <EditContributionModal contribution={editItem} onClose={()=>setEditItem(null)} onSuccess={refresh} />}
      {detailItem && (
        <PaymentDetailModal
          contribution={detailItem}
          canEdit={isApprover}
          canDelete={isSuperAdmin}
          onClose={()=>setDetailItem(null)}
          onPay={()=>{ setPayItem(detailItem); setDetailItem(null); }}
          onEdit={()=>{ setEditItem(detailItem); setDetailItem(null); }}
          onDelete={()=>{ handleDelete(detailItem); }}
        />
      )}
    </div>
  );
}
