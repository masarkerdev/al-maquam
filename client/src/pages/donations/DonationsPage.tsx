import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Heart, Plus, Trash2 } from 'lucide-react';
import { apiClient } from '@/api/client';
import { cn, formatCurrency, formatDate, toBengaliDigits } from '@/lib/utils';

interface Donation {
  id: string;
  donorName: string;
  donorPhone?: string;
  amount: number;
  donationType: string;
  donationDate: string;
  paymentMethod: string;
  referenceNo?: string;
  isAnonymous: boolean;
  note?: string;
  createdAt: string;
}

const DONATION_TYPES = ['GENERAL','ZAKAT','SADAQAH','SPECIAL_FUND','OTHER'];
const TYPE_LABELS: Record<string,string> = {
  GENERAL: 'সাধারণ', ZAKAT: 'যাকাত', SADAQAH: 'সাদাকা',
  SPECIAL_FUND: 'বিশেষ তহবিল', OTHER: 'অন্যান্য',
};
const TYPE_CLS: Record<string,string> = {
  GENERAL: 'bg-blue-100 text-blue-700',
  ZAKAT: 'bg-emerald-100 text-emerald-700',
  SADAQAH: 'bg-purple-100 text-purple-700',
  SPECIAL_FUND: 'bg-amber-100 text-amber-700',
  OTHER: 'bg-slate-100 text-slate-600',
};
const METHOD_LABELS: Record<string,string> = {
  CASH: 'নগদ', BANK: 'ব্যাংক', MOBILE: 'মোবাইল', OTHER: 'অন্যান্য',
};

// ── Add Donation Modal ────────────────────────────────────────────────────────
function AddDonationModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [form, setForm] = useState({
    donorName: '', donorPhone: '', amount: '',
    donationType: 'GENERAL', donationDate: new Date().toISOString().split('T')[0],
    paymentMethod: 'CASH', referenceNo: '', note: '', isAnonymous: false,
  });
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiClient.post('/donations', { ...form, amount: Number(form.amount) });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      setError(msg ?? 'অনুদান রেকর্ড ব্যর্থ হয়েছে');
    } finally { setLoading(false); }
  };

  const inputCls = "w-full h-9 rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-card shadow-xl animate-fade-in max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b px-6 py-4 sticky top-0 bg-card">
          <h2 className="text-lg font-semibold">অনুদান রেকর্ড</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xl">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>}

          <div className="flex items-center gap-2">
            <input type="checkbox" id="anon" checked={form.isAnonymous}
              onChange={e => setForm(f => ({ ...f, isAnonymous: e.target.checked }))} />
            <label htmlFor="anon" className="text-sm text-muted-foreground">নাম গোপন রাখুন (বেনামী)</label>
          </div>

          {!form.isAnonymous && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">দাতার নাম *</label>
                <input className={inputCls} placeholder="পূর্ণ নাম" required={!form.isAnonymous}
                  value={form.donorName} onChange={e => setForm(f => ({ ...f, donorName: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">ফোন</label>
                <input className={inputCls} placeholder="01XXXXXXXXX"
                  value={form.donorPhone} onChange={e => setForm(f => ({ ...f, donorPhone: e.target.value }))} />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">অনুদানের ধরন</label>
              <select className={inputCls} value={form.donationType}
                onChange={e => setForm(f => ({ ...f, donationType: e.target.value }))}>
                {DONATION_TYPES.map(t => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">তারিখ *</label>
              <input type="date" className={inputCls} required
                value={form.donationDate} onChange={e => setForm(f => ({ ...f, donationDate: e.target.value }))} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">পরিমাণ (৳) *</label>
              <input type="number" min="1" className={inputCls} placeholder="0" required
                value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">পেমেন্ট মাধ্যম</label>
              <select className={inputCls} value={form.paymentMethod}
                onChange={e => setForm(f => ({ ...f, paymentMethod: e.target.value }))}>
                {['CASH','BANK','MOBILE','OTHER'].map(m => <option key={m} value={m}>{METHOD_LABELS[m]}</option>)}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">রেফারেন্স নম্বর</label>
            <input className={inputCls} placeholder="ঐচ্ছিক"
              value={form.referenceNo} onChange={e => setForm(f => ({ ...f, referenceNo: e.target.value }))} />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">নোট</label>
            <input className={inputCls} placeholder="ঐচ্ছিক"
              value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 rounded-lg border py-2 text-sm font-medium hover:bg-muted">বাতিল</button>
            <button type="submit" disabled={loading}
              className="flex-1 rounded-lg bg-primary text-primary-foreground py-2 text-sm font-semibold hover:bg-primary/90 disabled:opacity-60">
              {loading ? 'সংরক্ষণ হচ্ছে…' : 'অনুদান রেকর্ড'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export function DonationsPage() {
  const [type,    setType]    = useState('');
  const [page,    setPage]    = useState(1);
  const [showAdd, setShowAdd] = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['donations', type, page],
    queryFn: async () => {
      const params: Record<string,string> = { page: String(page), limit: '15' };
      if (type) params.donationType = type;
      const { data } = await apiClient.get('/donations', { params });
      return data;
    },
    staleTime: 1000 * 60,
  });

  const donations: Donation[] = data?.data ?? [];
  const meta = data?.meta;
  const total = donations.reduce((s, d) => s + d.amount, 0);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['donations'] });

  const handleDelete = async (id: string) => {
    if (!confirm('এই অনুদানটি delete করবেন? Dashboard থেকেও বাদ যাবে।')) return;
    try { await apiClient.delete(`/donations/${id}`); refresh(); }
    catch (err: unknown) { alert((err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message ?? 'ব্যর্থ হয়েছে'); }
  };

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">অনুদান</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">ফাউন্ডেশনের অনুদান রেকর্ড ও ট্র্যাক করুন</p>
        </div>
        <button onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-2.5 text-sm font-semibold hover:bg-primary/90 shadow-sm">
          <Plus className="h-4 w-4" />অনুদান রেকর্ড
        </button>
      </div>

      {/* Summary card */}
      {donations.length > 0 && (
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">মোট (এই পৃষ্ঠা)</p>
              <p className="text-2xl font-bold text-emerald-700 mt-1">{formatCurrency(total)}</p>
            </div>
            <Heart className="h-8 w-8 text-red-400" />
          </div>
        </div>
      )}

      {/* Filter */}
      <div className="flex gap-3">
        <select value={type} onChange={e => { setType(e.target.value); setPage(1); }}
          className="h-9 rounded-xl border bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
          <option value="">সব ধরন</option>
          {DONATION_TYPES.map(t => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
        </select>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({length:8}).map((_,i) => <div key={i} className="h-14 rounded-xl border bg-muted animate-pulse" />)}
        </div>
      ) : donations.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Heart className="h-12 w-12 text-muted-foreground/30 mb-4" />
          <p className="font-semibold">এখনো কোনো অনুদান নেই</p>
          <p className="mt-1 text-sm text-muted-foreground">প্রথম অনুদান রেকর্ড করুন</p>
          <button onClick={() => setShowAdd(true)}
            className="mt-4 rounded-xl bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold hover:bg-primary/90">
            অনুদান রেকর্ড
          </button>
        </div>
      ) : (
        <>
          <div className="rounded-xl border bg-card overflow-hidden shadow-sm">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-slate-800 text-white">
                  {[
                    { h: 'তারিখ',   align: 'text-left' },
                    { h: 'দাতা',    align: 'text-left' },
                    { h: 'ধরন',     align: 'text-left' },
                    { h: 'পরিমাণ',  align: 'text-right' },
                    { h: 'মাধ্যম',   align: 'text-left' },
                    { h: 'অ্যাকশন', align: 'text-left' },
                  ].map(({ h, align }) => (
                    <th key={h} className={cn('px-4 py-3 text-xs font-semibold uppercase tracking-wide', align)}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {donations.map((d, i) => (
                  <tr key={d.id} className={cn('hover:bg-muted/30', i%2===0?'bg-background':'bg-slate-50/50')}>
                    <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{formatDate(d.donationDate)}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{d.isAnonymous ? 'বেনামী' : d.donorName}</p>
                      {d.donorPhone && !d.isAnonymous && <p className="text-xs text-muted-foreground">{d.donorPhone}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn('rounded-full px-2.5 py-0.5 text-[10px] font-semibold', TYPE_CLS[d.donationType] ?? 'bg-slate-100 text-slate-600')}>
                        {TYPE_LABELS[d.donationType] ?? d.donationType}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums font-semibold text-emerald-700">
                      {formatCurrency(d.amount)}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{METHOD_LABELS[d.paymentMethod] ?? d.paymentMethod}</td>
                    <td className="px-4 py-3 text-center">
                      <button onClick={() => handleDelete(d.id)}
                        className="rounded-lg bg-red-50 text-red-600 px-2 py-1 text-xs font-medium hover:bg-red-100">
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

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

      {showAdd && <AddDonationModal onClose={() => setShowAdd(false)} onSuccess={refresh} />}
    </div>
  );
}
