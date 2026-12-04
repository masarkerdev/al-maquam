import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Receipt, Plus, CheckCircle2, XCircle, Clock, Ban, Pencil, Trash2 } from 'lucide-react';
import { apiClient } from '@/api/client';
import { cn, formatCurrency, formatDate, toBengaliDigits } from '@/lib/utils';
import { statusLabel } from '@/lib/constants';
import { useAuthStore } from '@/store/auth.store';

// ── Types ─────────────────────────────────────────────────────────────────────
interface Expense {
  id: string;
  category: string;
  title: string;
  description?: string;
  amount: number;
  expenseDate: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'PAID';
  receiptUrl?: string;
  requestedBy?: { email: string };
  approvedBy?:  { email: string };
  approvedAt?:  string;
  createdAt:    string;
}

const CATEGORIES = ['UTILITIES','SALARY','MAINTENANCE','EVENTS','CHARITY','SUPPLIES','RENT','OTHER'];

const CAT_LABELS: Record<string,string> = {
  UTILITIES: 'ইউটিলিটি', SALARY: 'বেতন', MAINTENANCE: 'রক্ষণাবেক্ষণ',
  EVENTS: 'অনুষ্ঠান', CHARITY: 'দান', SUPPLIES: 'সরঞ্জাম',
  RENT: 'ভাড়া', OTHER: 'অন্যান্য',
};

const STATUS_CONFIG = {
  PENDING:  { cls: 'bg-amber-100  text-amber-700',   icon: Clock,        label: 'অপেক্ষমাণ'  },
  APPROVED: { cls: 'bg-blue-100   text-blue-700',    icon: CheckCircle2, label: 'অনুমোদিত' },
  PAID:     { cls: 'bg-emerald-100 text-emerald-700', icon: CheckCircle2, label: 'পরিশোধিত'     },
  REJECTED: { cls: 'bg-red-100    text-red-700',     icon: XCircle,      label: 'প্রত্যাখ্যাত' },
};

// ── Add Expense Modal ─────────────────────────────────────────────────────────
function AddExpenseModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [form, setForm] = useState({
    category: 'UTILITIES',
    title: '',
    description: '',
    amount: '',
    expenseDate: new Date().toISOString().split('T')[0],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiClient.post('/expenses', { ...form, amount: Number(form.amount) });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      setError(msg ?? 'খরচ যোগ ব্যর্থ হয়েছে');
    } finally {
      setLoading(false);
    }
  };

  const inputCls = "w-full h-9 rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-card shadow-xl animate-fade-in">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">খরচের অনুরোধ যোগ</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xl">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">খাত *</label>
              <select className={inputCls} value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                {CATEGORIES.map(c => <option key={c} value={c}>{CAT_LABELS[c]}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">তারিখ *</label>
              <input type="date" className={inputCls} required
                value={form.expenseDate} onChange={e => setForm(f => ({ ...f, expenseDate: e.target.value }))} />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">শিরোনাম *</label>
            <input className={inputCls} placeholder="যেমন বিদ্যুৎ বিল" required
              value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">পরিমাণ (৳) *</label>
            <input type="number" min="1" className={inputCls} placeholder="0" required
              value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">বিবরণ</label>
            <input className={inputCls} placeholder="ঐচ্ছিক বিস্তারিত"
              value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 rounded-lg border py-2 text-sm font-medium hover:bg-muted transition-colors">বাতিল</button>
            <button type="submit" disabled={loading}
              className="flex-1 rounded-lg bg-primary text-primary-foreground py-2 text-sm font-semibold hover:bg-primary/90 disabled:opacity-60">
              {loading ? 'জমা হচ্ছে…' : 'অনুরোধ জমা দিন'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Mobile card (shown on small screens instead of the table) ──────────────────
function ExpenseMobileCard({ e, isApprover, onSelect, onApprove, onReject, onMarkPaid }: {
  e: Expense;
  isApprover: boolean;
  onSelect: () => void;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  onMarkPaid: (id: string) => void;
}) {
  const cfg  = STATUS_CONFIG[e.status];
  const Icon = cfg.icon;

  return (
    <div onClick={onSelect}
      className="rounded-xl border bg-card p-4 shadow-sm active:bg-muted/30 transition-colors">
      {/* Title + status */}
      <div className="flex items-start justify-between gap-2">
        <p className="font-semibold text-foreground leading-snug">{e.title}</p>
        <span className={cn('shrink-0 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold', cfg.cls)}>
          <Icon className="h-3 w-3" />{cfg.label}
        </span>
      </div>

      {/* Category + date */}
      <div className="mt-2 flex items-center gap-2 flex-wrap">
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium">
          {CAT_LABELS[e.category] ?? e.category}
        </span>
        <span className="text-xs text-muted-foreground">{formatDate(e.expenseDate)}</span>
      </div>

      {/* Amount */}
      <div className="mt-3 flex items-center justify-between border-t pt-3">
        <span className="text-xs text-muted-foreground">পরিমাণ</span>
        <span className="text-base font-bold text-red-700 tabular-nums">{formatCurrency(e.amount)}</span>
      </div>

      {/* Actions */}
      {isApprover && e.status === 'PENDING' && (
        <div className="mt-3 flex gap-2" onClick={ev => ev.stopPropagation()}>
          <button onClick={() => onApprove(e.id)}
            className="flex-1 rounded-lg bg-emerald-100 text-emerald-700 py-2 text-xs font-semibold hover:bg-emerald-200">
            ✓ অনুমোদন
          </button>
          <button onClick={() => onReject(e.id)}
            className="flex-1 rounded-lg bg-red-100 text-red-700 py-2 text-xs font-semibold hover:bg-red-200">
            ✕ প্রত্যাখ্যান
          </button>
        </div>
      )}
      {isApprover && e.status === 'APPROVED' && (
        <div className="mt-3" onClick={ev => ev.stopPropagation()}>
          <button onClick={() => onMarkPaid(e.id)}
            className="w-full rounded-lg bg-blue-100 text-blue-700 py-2 text-xs font-semibold hover:bg-blue-200">
            পরিশোধিত করুন
          </button>
        </div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export function ExpensesPage() {
  const { user } = useAuthStore();
  const isApprover = user?.role === 'SUPER_ADMIN' || user?.role === 'ACCOUNTANT';

  const [status,   setStatus]   = useState('');
  const [category, setCategory] = useState('');
  const [page,     setPage]     = useState(1);
  const [showAdd,  setShowAdd]  = useState(false);
  const [selected, setSelected] = useState<Expense | null>(null);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['expenses', status, category, page],
    queryFn: async () => {
      const params: Record<string, string> = { page: String(page), limit: '15' };
      if (status)   params.status   = status;
      if (category) params.category = category;
      const { data } = await apiClient.get('/expenses', { params });
      return data;
    },
    staleTime: 1000 * 60,
  });

  const expenses: Expense[] = data?.data ?? [];
  const meta = data?.meta;
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['expenses'] });

  const handleApprove = async (id: string) => {
    try { await apiClient.post(`/expenses/${id}/approve`); refresh(); setSelected(null); }
    catch (err: unknown) { alert((err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message ?? 'ব্যর্থ হয়েছে'); }
  };

  const handleReject = async (id: string) => {
    try { await apiClient.post(`/expenses/${id}/reject`); refresh(); setSelected(null); }
    catch (err: unknown) { alert((err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message ?? 'ব্যর্থ হয়েছে'); }
  };

  const handleMarkPaid = async (id: string) => {
    try { await apiClient.post(`/expenses/${id}/mark-paid`); refresh(); setSelected(null); }
    catch (err: unknown) { alert((err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message ?? 'ব্যর্থ হয়েছে'); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('এই খরচটি delete করবেন? Dashboard থেকেও বাদ যাবে।')) return;
    try { await apiClient.delete(`/expenses/${id}`); refresh(); setSelected(null); }
    catch (err: unknown) { alert((err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message ?? 'ব্যর্থ হয়েছে'); }
  };

  const selectCls = "h-9 flex-1 sm:flex-none rounded-xl border bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">খরচ</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            ফাউন্ডেশনের খরচ ট্র্যাক ও অনুমোদন করুন
          </p>
        </div>
        <button onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-2.5 text-sm font-semibold hover:bg-primary/90 shadow-sm">
          <Plus className="h-4 w-4" />খরচ যোগ
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select className={selectCls} value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
          <option value="">সব অবস্থা</option>
          {['PENDING','APPROVED','PAID','REJECTED'].map(s => <option key={s} value={s}>{STATUS_CONFIG[s as keyof typeof STATUS_CONFIG].label}</option>)}
        </select>
        <select className={selectCls} value={category} onChange={e => { setCategory(e.target.value); setPage(1); }}>
          <option value="">সব খাত</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{CAT_LABELS[c]}</option>)}
        </select>
      </div>

      {/* Table / Cards */}
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({length:8}).map((_,i) => <div key={i} className="h-16 rounded-xl border bg-muted animate-pulse" />)}
        </div>
      ) : expenses.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Receipt className="h-12 w-12 text-muted-foreground/30 mb-4" />
          <p className="font-semibold">কোনো খরচ পাওয়া যায়নি</p>
          <p className="mt-1 text-sm text-muted-foreground">প্রথম খরচের অনুরোধ যোগ করুন</p>
          <button onClick={() => setShowAdd(true)}
            className="mt-4 rounded-xl bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold hover:bg-primary/90">
            খরচ যোগ
          </button>
        </div>
      ) : (
        <>
          {/* ── Desktop table (md and up) ── */}
          <div className="hidden md:block rounded-xl border bg-card overflow-x-auto shadow-sm">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-slate-800 text-white">
                  {[
                    { h: 'তারিখ',    align: 'text-left' },
                    { h: 'খাত',      align: 'text-left' },
                    { h: 'শিরোনাম',  align: 'text-left' },
                    { h: 'পরিমাণ',   align: 'text-right' },
                    { h: 'অবস্থা',    align: 'text-center' },
                    { h: 'অ্যাকশন',  align: 'text-center' },
                  ].map(({ h, align }) => (
                    <th key={h} className={cn('px-4 py-3 text-xs font-semibold uppercase tracking-wide whitespace-nowrap', align)}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {expenses.map((e, i) => {
                  const cfg  = STATUS_CONFIG[e.status];
                  const Icon = cfg.icon;
                  return (
                    <tr key={e.id}
                      onClick={() => setSelected(e)}
                      className={cn('transition-colors hover:bg-muted/30 cursor-pointer', i%2===0?'bg-background':'bg-slate-50/50')}>
                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{formatDate(e.expenseDate)}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium whitespace-nowrap">
                          {CAT_LABELS[e.category] ?? e.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium">{e.title}</td>
                      <td className="px-4 py-3 text-right tabular-nums font-semibold text-red-700 whitespace-nowrap">
                        {formatCurrency(e.amount)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold whitespace-nowrap', cfg.cls)}>
                          <Icon className="h-3 w-3" />{cfg.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {isApprover && e.status === 'PENDING' && (
                          <div className="flex justify-center gap-1" onClick={ev => ev.stopPropagation()}>
                            <button onClick={() => handleApprove(e.id)}
                              className="rounded-lg bg-emerald-100 text-emerald-700 px-2 py-1 text-xs font-semibold hover:bg-emerald-200 whitespace-nowrap">
                              ✓ অনুমোদন
                            </button>
                            <button onClick={() => handleReject(e.id)}
                              className="rounded-lg bg-red-100 text-red-700 px-2 py-1 text-xs font-semibold hover:bg-red-200 whitespace-nowrap">
                              ✕ প্রত্যাখ্যান
                            </button>
                          </div>
                        )}
                        {isApprover && e.status === 'APPROVED' && (
                          <button onClick={ev => { ev.stopPropagation(); handleMarkPaid(e.id); }}
                            className="rounded-lg bg-blue-100 text-blue-700 px-2 py-1 text-xs font-semibold hover:bg-blue-200 whitespace-nowrap">
                            পরিশোধিত করুন
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* ── Mobile cards (below md) ── */}
          <div className="md:hidden space-y-3">
            {expenses.map(e => (
              <ExpenseMobileCard
                key={e.id}
                e={e}
                isApprover={isApprover}
                onSelect={() => setSelected(e)}
                onApprove={handleApprove}
                onReject={handleReject}
                onMarkPaid={handleMarkPaid}
              />
            ))}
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

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-card shadow-xl animate-fade-in">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="text-lg font-semibold">খরচের বিস্তারিত</h2>
              <button onClick={() => setSelected(null)} className="text-muted-foreground hover:text-foreground text-xl">✕</button>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-3 rounded-xl bg-muted/30 p-4">
                {[
                  { label: 'শিরোনাম',   value: selected.title },
                  { label: 'খাত',       value: CAT_LABELS[selected.category] ?? selected.category },
                  { label: 'পরিমাণ',    value: formatCurrency(selected.amount) },
                  { label: 'তারিখ',     value: formatDate(selected.expenseDate) },
                  { label: 'অবস্থা',     value: STATUS_CONFIG[selected.status].label },
                  { label: 'অনুরোধকারী', value: selected.requestedBy?.email ?? '—' },
                  { label: 'বিবরণ',     value: selected.description || '—' },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between text-sm gap-3">
                    <span className="text-muted-foreground shrink-0">{label}</span>
                    <span className="font-medium text-right break-words">{value}</span>
                  </div>
                ))}
              </div>

              {/* Approve / Reject / Mark paid inside detail too */}
              {isApprover && selected.status === 'PENDING' && (
                <div className="flex gap-2">
                  <button onClick={() => handleApprove(selected.id)}
                    className="flex-1 rounded-xl bg-emerald-100 text-emerald-700 py-2.5 text-sm font-semibold hover:bg-emerald-200">
                    ✓ অনুমোদন
                  </button>
                  <button onClick={() => handleReject(selected.id)}
                    className="flex-1 rounded-xl bg-red-100 text-red-700 py-2.5 text-sm font-semibold hover:bg-red-200">
                    ✕ প্রত্যাখ্যান
                  </button>
                </div>
              )}
              {isApprover && selected.status === 'APPROVED' && (
                <button onClick={() => handleMarkPaid(selected.id)}
                  className="w-full rounded-xl bg-blue-100 text-blue-700 py-2.5 text-sm font-semibold hover:bg-blue-200">
                  পরিশোধিত করুন
                </button>
              )}

              <button onClick={() => setSelected(null)}
                className="w-full rounded-xl border py-2.5 text-sm font-medium hover:bg-muted">বন্ধ</button>
              <button onClick={() => handleDelete(selected.id)}
                className="w-full rounded-xl border border-red-300 bg-red-50 text-red-700 py-2.5 text-sm font-medium hover:bg-red-100">
                🗑 খরচ মুছুন
              </button>
            </div>
          </div>
        </div>
      )}

      {showAdd && <AddExpenseModal onClose={() => setShowAdd(false)} onSuccess={refresh} />}
    </div>
  );
}
