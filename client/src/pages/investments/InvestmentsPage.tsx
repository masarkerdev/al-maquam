import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Landmark, Building2, Sprout, Home, Boxes, TrendingUp, TrendingDown,
  Plus, Pencil, Trash2, RefreshCw, Users, X, PieChart, ChevronDown, Wallet,
} from 'lucide-react';
import { apiClient } from '@/api/client';
import { formatCurrency } from '@/lib/utils';

// ── Types ───────────────────────────────────────────────────────────────────────
interface Investment {
  id: string; type: string; title: string; description: string;
  investedAmount: number; currentValue: number; gain: number;
  investedAt: string; status: string; note: string;
}
interface Summary {
  count: number; totalInvested: number; totalCurrentValue: number; totalGain: number;
  byType: Record<string, { invested: number; current: number; count: number }>;
}
interface Treasury {
  income: number; expenses: number; base: number; invested: number;
  cashInHand: number; ceilingPct: number; investCeiling: number;
  availableToInvest: number; reservePct: number; reserveAmount: number;
}
interface OwnershipRow {
  memberId: string; membershipNo: string; fullName: string;
  capital: number; sharePercent: number; shareOfGain: number; currentValue: number;
}
interface Ownership {
  totalCapital: number; totalInvested: number; totalCurrentValue: number; totalGain: number;
  members: OwnershipRow[];
}

const TYPE_META: Record<string, { label: string; icon: React.ElementType; cls: string }> = {
  BUSINESS: { label: 'ব্যবসা', icon: Building2, cls: 'bg-amber-100 text-amber-700' },
  LAND:     { label: 'জমি',    icon: Sprout,    cls: 'bg-emerald-100 text-emerald-700' },
  BUILDING: { label: 'ভবন',    icon: Home,      cls: 'bg-blue-100 text-blue-700' },
  OTHER:    { label: 'অন্যান্য', icon: Boxes,    cls: 'bg-slate-100 text-slate-700' },
};
const STATUS_META: Record<string, { label: string; cls: string }> = {
  ACTIVE: { label: 'সক্রিয়',  cls: 'bg-emerald-100 text-emerald-700' },
  SOLD:   { label: 'বিক্রিত', cls: 'bg-amber-100 text-amber-700' },
  CLOSED: { label: 'বন্ধ',    cls: 'bg-slate-200 text-slate-600' },
};
const inputCls = 'w-full h-10 rounded-xl border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring';

// ── Summary tiles ────────────────────────────────────────────────────────────────
function SummaryTiles({ s }: { s?: Summary }) {
  const tiles = [
    { label: 'মোট বিনিয়োগ',   value: s?.totalInvested ?? 0,     cls: 'text-foreground' },
    { label: 'বর্তমান মূল্য',  value: s?.totalCurrentValue ?? 0, cls: 'text-primary' },
  ];
  const gain = s?.totalGain ?? 0;
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {tiles.map(t => (
        <div key={t.label} className="rounded-2xl border bg-card p-5 shadow-sm">
          <p className="text-xs font-medium text-muted-foreground">{t.label}</p>
          <p className={`mt-2 text-2xl font-bold ${t.cls}`}>{formatCurrency(t.value)}</p>
        </div>
      ))}
      <div className="rounded-2xl border bg-card p-5 shadow-sm">
        <p className="text-xs font-medium text-muted-foreground">মোট মুনাফা / বৃদ্ধি</p>
        <p className={`mt-2 flex items-center gap-1.5 text-2xl font-bold ${gain >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
          {gain >= 0 ? <TrendingUp className="h-5 w-5" /> : <TrendingDown className="h-5 w-5" />}
          {formatCurrency(Math.abs(gain))}
        </p>
      </div>
    </div>
  );
}

// ── Treasury (cash position) ───────────────────────────────────────────────────────
function TreasuryCard({ t }: { t?: Treasury }) {
  if (!t) return null;
  const tiles = [
    { label: 'নগদ আয়', value: t.income, cls: 'text-emerald-600' },
    { label: 'খরচ', value: t.expenses, cls: 'text-red-600' },
    { label: 'সক্রিয় বিনিয়োগ', value: t.invested, cls: 'text-foreground' },
    { label: 'হাতে নগদ', value: t.cashInHand, cls: 'text-primary' },
  ];
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-sm">
      <div className="mb-3 flex items-center gap-2">
        <Wallet className="h-5 w-5 text-muted-foreground" />
        <h3 className="text-base font-semibold">তহবিল হিসাব</h3>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map(x => (
          <div key={x.label} className="rounded-xl border p-3">
            <p className="text-[11px] text-muted-foreground">{x.label}</p>
            <p className={`mt-1 text-lg font-bold ${x.cls}`}>{formatCurrency(x.value)}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-primary/5 border border-primary/20 px-4 py-3 text-sm">
        <span>এখন <b>বিনিয়োগযোগ্য</b> (হাতে নগদের {t.ceilingPct}%)</span>
        <span className="text-lg font-bold text-primary">{formatCurrency(t.availableToInvest)}</span>
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">
        অন্তত {t.reservePct}% ({formatCurrency(t.reserveAmount)}) নগদ রিজার্ভ রাখা হয় — এর বেশি বিনিয়োগ করা যাবে না।
      </p>
    </div>
  );
}

// ── Add / Edit modal ─────────────────────────────────────────────────────────────
function InvestmentModal({ edit, available, onClose, onSaved }: {
  edit: Investment | null; available?: number; onClose: () => void; onSaved: () => void;
}) {
  const [form, setForm] = useState({
    type: edit?.type ?? 'BUSINESS',
    title: edit?.title ?? '',
    investedAmount: edit?.investedAmount?.toString() ?? '',
    currentValue: edit?.currentValue?.toString() ?? '',
    investedAt: edit?.investedAt ?? new Date().toISOString().split('T')[0],
    status: edit?.status ?? 'ACTIVE',
    description: edit?.description ?? '',
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const save = async () => {
    setErr('');
    if (form.title.trim().length < 2) { setErr('শিরোনাম দিন'); return; }
    if (!form.investedAmount || Number(form.investedAmount) <= 0) { setErr('বিনিয়োগের পরিমাণ দিন'); return; }
    setBusy(true);
    try {
      const payload = {
        type: form.type, title: form.title.trim(),
        investedAmount: Number(form.investedAmount),
        currentValue: form.currentValue ? Number(form.currentValue) : Number(form.investedAmount),
        investedAt: form.investedAt, status: form.status, description: form.description,
      };
      if (edit) await apiClient.patch(`/investments/${edit.id}`, payload);
      else      await apiClient.post('/investments', payload);
      onSaved();
    } catch (e: unknown) {
      setErr((e as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message ?? 'সেভ করা যায়নি');
    } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl bg-card p-6 shadow-xl" onClick={e => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold">{edit ? 'বিনিয়োগ সম্পাদনা' : 'নতুন বিনিয়োগ'}</h3>
          <button onClick={onClose}><X className="h-5 w-5 text-muted-foreground" /></button>
        </div>
        {err && <div className="mb-3 rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{err}</div>}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">ধরন</span>
            <select className={inputCls} value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
              {Object.entries(TYPE_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">স্ট্যাটাস</span>
            <select className={inputCls} value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
              {Object.entries(STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </label>
          <label className="space-y-1.5 sm:col-span-2">
            <span className="text-xs font-medium text-muted-foreground">শিরোনাম</span>
            <input className={inputCls} placeholder="যেমন: অলুয়া বাজারের দোকান" value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">বিনিয়োগের পরিমাণ (৳)</span>
            <input type="number" className={inputCls} value={form.investedAmount}
              onChange={e => setForm(f => ({ ...f, investedAmount: e.target.value }))} />
            {!edit && available !== undefined && (
              <span className="text-[11px] text-muted-foreground">এখন সর্বোচ্চ {formatCurrency(available)} বিনিয়োগযোগ্য</span>
            )}
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">বর্তমান মূল্য (৳)</span>
            <input type="number" className={inputCls} placeholder="খালি রাখলে = বিনিয়োগ" value={form.currentValue}
              onChange={e => setForm(f => ({ ...f, currentValue: e.target.value }))} />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">বিনিয়োগের তারিখ</span>
            <input type="date" className={inputCls} value={form.investedAt}
              onChange={e => setForm(f => ({ ...f, investedAt: e.target.value }))} />
          </label>
          <label className="space-y-1.5 sm:col-span-2">
            <span className="text-xs font-medium text-muted-foreground">বিবরণ (ঐচ্ছিক)</span>
            <input className={inputCls} value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
          </label>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-xl border px-4 py-2 text-sm font-medium hover:bg-muted">বাতিল</button>
          <button onClick={save} disabled={busy}
            className="rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60">
            {busy ? 'সেভ হচ্ছে…' : 'সেভ করুন'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Ownership table ──────────────────────────────────────────────────────────────
function OwnershipPanel() {
  const { data, isLoading } = useQuery({
    queryKey: ['investments', 'ownership'],
    queryFn: async () => (await apiClient.get('/investments/ownership')).data.data as Ownership,
    retry: false,
  });
  if (isLoading) return <div className="h-32 animate-pulse rounded-2xl bg-muted" />;
  const rows = data?.members ?? [];
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-sm">
      <div className="mb-3 flex items-center gap-2">
        <Users className="h-5 w-5 text-muted-foreground" />
        <h3 className="text-base font-semibold">সদস্যদের অংশীদারিত্ব (সময়-ভারিত)</h3>
      </div>
      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">কোনো পরিশোধিত চাঁদা নেই।</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="py-2 pr-3">সদস্য</th>
                <th className="py-2 px-3 text-right">মোট জমা</th>
                <th className="py-2 px-3 text-right">শেয়ার %</th>
                <th className="py-2 px-3 text-right">অর্জিত মুনাফা</th>
                <th className="py-2 pl-3 text-right">বর্তমান মূল্য</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.memberId} className="border-b last:border-0">
                  <td className="py-2 pr-3">
                    <div className="font-medium">{r.fullName}</div>
                    <div className="text-xs text-muted-foreground">{r.membershipNo}</div>
                  </td>
                  <td className="py-2 px-3 text-right">{formatCurrency(r.capital)}</td>
                  <td className="py-2 px-3 text-right font-semibold text-primary">{r.sharePercent.toFixed(2)}%</td>
                  <td className={`py-2 px-3 text-right ${r.shareOfGain >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                    {formatCurrency(r.shareOfGain)}
                  </td>
                  <td className="py-2 pl-3 text-right font-semibold">{formatCurrency(r.currentValue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Profit distribution ───────────────────────────────────────────────────────────
interface Distribution {
  id: string; title: string; totalProfit: number; asOfDate: string;
  mode: string; note: string; memberCount: number;
}
interface DistEntry { memberId: string; membershipNo: string; fullName: string; sharePercent: number; amount: number; }
interface DistDetail extends Distribution { entries: DistEntry[]; }

const DIST_MODE: Record<string, { label: string; cls: string }> = {
  REINVEST: { label: 'পুনঃবিনিয়োগ', cls: 'bg-blue-100 text-blue-700' },
  PAYOUT:   { label: 'নগদ পরিশোধ',  cls: 'bg-emerald-100 text-emerald-700' },
};

function DistributionModal({ suggested, onClose, onSaved }: {
  suggested: number; onClose: () => void; onSaved: () => void;
}) {
  const [form, setForm] = useState({
    title: `${new Date().getFullYear()} সালের মুনাফা`,
    totalProfit: suggested > 0 ? String(Math.round(suggested)) : '',
    asOfDate: new Date().toISOString().split('T')[0],
    mode: 'REINVEST',
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const save = async () => {
    setErr('');
    if (form.title.trim().length < 2) { setErr('শিরোনাম দিন'); return; }
    if (!form.totalProfit || Number(form.totalProfit) <= 0) { setErr('মোট মুনাফার পরিমাণ দিন'); return; }
    setBusy(true);
    try {
      await apiClient.post('/investments/distributions', {
        title: form.title.trim(), totalProfit: Number(form.totalProfit),
        asOfDate: form.asOfDate, mode: form.mode,
      });
      onSaved();
    } catch (e: unknown) {
      setErr((e as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message ?? 'সেভ করা যায়নি');
    } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-card p-6 shadow-xl" onClick={e => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold">নতুন মুনাফা বণ্টন</h3>
          <button onClick={onClose}><X className="h-5 w-5 text-muted-foreground" /></button>
        </div>
        {err && <div className="mb-3 rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{err}</div>}
        <div className="space-y-3">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">শিরোনাম</span>
            <input className={inputCls} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">মোট মুনাফা (৳)</span>
            <input type="number" className={inputCls} value={form.totalProfit}
              onChange={e => setForm(f => ({ ...f, totalProfit: e.target.value }))} />
            {suggested > 0 && <span className="text-[11px] text-muted-foreground">বর্তমান বৃদ্ধি: {formatCurrency(suggested)}</span>}
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-muted-foreground">হিসাবের তারিখ</span>
              <input type="date" className={inputCls} value={form.asOfDate}
                onChange={e => setForm(f => ({ ...f, asOfDate: e.target.value }))} />
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-muted-foreground">ধরন</span>
              <select className={inputCls} value={form.mode} onChange={e => setForm(f => ({ ...f, mode: e.target.value }))}>
                <option value="REINVEST">পুনঃবিনিয়োগ</option>
                <option value="PAYOUT">নগদ পরিশোধ</option>
              </select>
            </label>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-xl border px-4 py-2 text-sm font-medium hover:bg-muted">বাতিল</button>
          <button onClick={save} disabled={busy}
            className="rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60">
            {busy ? 'হিসাব হচ্ছে…' : 'বণ্টন করুন'}
          </button>
        </div>
      </div>
    </div>
  );
}

function DistributionRow({ d, onDelete }: { d: Distribution; onDelete: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const detail = useQuery({
    queryKey: ['investments', 'distribution', d.id],
    queryFn: async () => (await apiClient.get(`/investments/distributions/${d.id}`)).data.data as DistDetail,
    enabled: open, retry: false,
  });
  const mm = DIST_MODE[d.mode] ?? DIST_MODE.REINVEST;
  return (
    <div className="rounded-xl border">
      <div className="flex flex-wrap items-center gap-3 p-4">
        <button onClick={() => setOpen(o => !o)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
          <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-semibold">{d.title}</span>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${mm.cls}`}>{mm.label}</span>
            </div>
            <div className="text-xs text-muted-foreground">{d.asOfDate} · {d.memberCount} জন</div>
          </div>
        </button>
        <span className="font-bold text-primary">{formatCurrency(d.totalProfit)}</span>
        <button title="মুছুন" onClick={() => onDelete(d.id)}
          className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
      </div>
      {open && (
        <div className="border-t px-4 py-3">
          {detail.isLoading ? <div className="h-16 animate-pulse rounded bg-muted" /> : (
            <table className="w-full text-sm">
              <thead><tr className="border-b text-left text-xs text-muted-foreground">
                <th className="py-1.5 pr-3">সদস্য</th>
                <th className="py-1.5 px-3 text-right">শেয়ার %</th>
                <th className="py-1.5 pl-3 text-right">প্রাপ্য</th>
              </tr></thead>
              <tbody>
                {(detail.data?.entries ?? []).map(e => (
                  <tr key={e.memberId} className="border-b last:border-0">
                    <td className="py-1.5 pr-3">{e.fullName} <span className="text-xs text-muted-foreground">({e.membershipNo})</span></td>
                    <td className="py-1.5 px-3 text-right">{e.sharePercent.toFixed(2)}%</td>
                    <td className="py-1.5 pl-3 text-right font-semibold">{formatCurrency(e.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}

function DistributionsPanel({ suggested }: { suggested: number }) {
  const qc = useQueryClient();
  const [modal, setModal] = useState(false);
  const list = useQuery({
    queryKey: ['investments', 'distributions'],
    queryFn: async () => (await apiClient.get('/investments/distributions')).data.data as Distribution[],
    retry: false,
  });
  const del = async (id: string) => {
    if (!window.confirm('এই বণ্টন মুছে ফেলবেন?')) return;
    await apiClient.delete(`/investments/distributions/${id}`);
    qc.invalidateQueries({ queryKey: ['investments', 'distributions'] });
  };
  const rows = list.data ?? [];
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <PieChart className="h-5 w-5 text-muted-foreground" />
          <h3 className="text-base font-semibold">মুনাফা বণ্টন</h3>
        </div>
        <button onClick={() => setModal(true)}
          className="flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
          <Plus className="h-4 w-4" />নতুন বণ্টন
        </button>
      </div>
      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">এখনো কোনো বণ্টন হয়নি।</p>
      ) : (
        <div className="grid gap-2">
          {rows.map(d => <DistributionRow key={d.id} d={d} onDelete={del} />)}
        </div>
      )}
      {modal && (
        <DistributionModal suggested={suggested} onClose={() => setModal(false)}
          onSaved={() => { qc.invalidateQueries({ queryKey: ['investments', 'distributions'] }); setModal(false); }} />
      )}
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────────
export function InvestmentsPage() {
  const qc = useQueryClient();
  const list = useQuery({
    queryKey: ['investments', 'list'],
    queryFn: async () => (await apiClient.get('/investments')).data.data as Investment[],
    retry: false,
  });
  const summary = useQuery({
    queryKey: ['investments', 'summary'],
    queryFn: async () => (await apiClient.get('/investments/summary')).data.data as Summary,
    retry: false,
  });
  const treasury = useQuery({
    queryKey: ['investments', 'treasury'],
    queryFn: async () => (await apiClient.get('/investments/treasury')).data.data as Treasury,
    retry: false,
  });

  const [modal, setModal] = useState<{ open: boolean; edit: Investment | null }>({ open: false, edit: null });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['investments'] });
    setModal({ open: false, edit: null });
  };

  const updateValue = async (inv: Investment) => {
    const v = window.prompt(`"${inv.title}" এর নতুন বর্তমান মূল্য (৳):`, String(inv.currentValue));
    if (v === null) return;
    const num = Number(v);
    if (!Number.isFinite(num) || num < 0) return;
    await apiClient.patch(`/investments/${inv.id}/value`, { currentValue: num });
    qc.invalidateQueries({ queryKey: ['investments'] });
  };

  const remove = async (inv: Investment) => {
    if (!window.confirm(`"${inv.title}" মুছে ফেলবেন?`)) return;
    await apiClient.delete(`/investments/${inv.id}`);
    qc.invalidateQueries({ queryKey: ['investments'] });
  };

  const rows = list.data ?? [];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold"><Landmark className="h-6 w-6" />বিনিয়োগ ও সম্পদ</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">সমিতির তহবিল যেসব খাতে বিনিয়োগ হয়েছে ও সদস্যদের অংশীদারিত্ব</p>
        </div>
        <button onClick={() => setModal({ open: true, edit: null })}
          className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
          <Plus className="h-4 w-4" />নতুন বিনিয়োগ
        </button>
      </div>

      <TreasuryCard t={treasury.data} />

      <SummaryTiles s={summary.data} />

      {/* Investments list */}
      <div className="rounded-2xl border bg-card p-5 shadow-sm">
        <h3 className="mb-3 text-base font-semibold">বিনিয়োগের তালিকা</h3>
        {list.isLoading ? (
          <div className="h-24 animate-pulse rounded-xl bg-muted" />
        ) : rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">এখনো কোনো বিনিয়োগ যোগ করা হয়নি।</p>
        ) : (
          <div className="grid gap-3">
            {rows.map(inv => {
              const tm = TYPE_META[inv.type] ?? TYPE_META.OTHER;
              const sm = STATUS_META[inv.status] ?? STATUS_META.ACTIVE;
              const Icon = tm.icon;
              return (
                <div key={inv.id} className="flex flex-wrap items-center gap-3 rounded-xl border p-4">
                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tm.cls}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{inv.title}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${sm.cls}`}>{sm.label}</span>
                    </div>
                    <div className="text-xs text-muted-foreground">{tm.label} · {inv.investedAt}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-muted-foreground">বিনিয়োগ → বর্তমান</div>
                    <div className="text-sm font-medium">
                      {formatCurrency(inv.investedAmount)} → <span className="font-semibold">{formatCurrency(inv.currentValue)}</span>
                    </div>
                    <div className={`text-xs font-semibold ${inv.gain >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {inv.gain >= 0 ? '+' : '−'}{formatCurrency(Math.abs(inv.gain))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button title="মূল্য আপডেট" onClick={() => updateValue(inv)}
                      className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-primary"><RefreshCw className="h-4 w-4" /></button>
                    <button title="সম্পাদনা" onClick={() => setModal({ open: true, edit: inv })}
                      className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-primary"><Pencil className="h-4 w-4" /></button>
                    <button title="মুছুন" onClick={() => remove(inv)}
                      className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <OwnershipPanel />

      <DistributionsPanel suggested={summary.data?.totalGain ?? 0} />

      {modal.open && (
        <InvestmentModal edit={modal.edit} available={treasury.data?.availableToInvest}
          onClose={() => setModal({ open: false, edit: null })} onSaved={refresh} />
      )}
    </div>
  );
}
