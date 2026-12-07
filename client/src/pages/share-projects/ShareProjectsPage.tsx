import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Plus, Pencil, Trash2, RefreshCw, Users, X, TrendingUp, TrendingDown, Layers,
} from 'lucide-react';
import { apiClient } from '@/api/client';
import { formatCurrency } from '@/lib/utils';

// ── Types ───────────────────────────────────────────────────────────────────────
interface Project {
  id: string; title: string; description: string; unitPrice: number; totalUnits: number;
  targetAmount: number; currentValue: number; status: string; startedAt: string; note: string;
  soldUnits: number; raised: number; gain: number; holderCount: number;
}
interface Holding {
  id: string; memberId: string; membershipNo: string; fullName: string;
  units: number; amountPaid: number; paidUnits: number; due: number;
  ownershipPercent: number; currentValue: number; gain: number;
}
interface SettleEntry {
  memberId: string; membershipNo: string; fullName: string;
  units: number; capital: number; sharePercent: number; payout: number; profit: number;
}
interface Settlement {
  id: string; saleAmount: number; totalCapital: number; totalProfit: number;
  mode: string; asOfDate: string; note: string; entries: SettleEntry[];
}
interface ProjectDetail extends Project { holdings: Holding[]; settlement?: Settlement | null }
interface MemberLite { id: string; membershipNo: string; fullName: string }

const SETTLE_MODE: Record<string, string> = {
  CASH: 'নগদ ফেরত', SAVINGS: 'সঞ্চয়ে যোগ', REINVEST: 'পুনঃবিনিয়োগ',
};

const STATUS_META: Record<string, { label: string; cls: string }> = {
  FUNDING: { label: 'তহবিল সংগ্রহ', cls: 'bg-amber-100 text-amber-700' },
  ACTIVE:  { label: 'সক্রিয়',       cls: 'bg-emerald-100 text-emerald-700' },
  CLOSED:  { label: 'বন্ধ',         cls: 'bg-slate-200 text-slate-600' },
};
const inputCls = 'w-full h-10 rounded-xl border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring';

function useMembers() {
  return useQuery({
    queryKey: ['members', 'all-lite'],
    queryFn: async () => (await apiClient.get('/members', { params: { limit: '100' } })).data.data as MemberLite[],
    staleTime: 60_000, retry: false,
  });
}

// ── Create / edit project modal ────────────────────────────────────────────────
function ProjectModal({ edit, onClose, onSaved }: { edit: Project | null; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    title: edit?.title ?? '',
    unitPrice: edit?.unitPrice?.toString() ?? '20000',
    totalUnits: edit?.totalUnits?.toString() ?? '',
    currentValue: edit?.currentValue?.toString() ?? '',
    status: edit?.status ?? 'FUNDING',
    startedAt: edit?.startedAt ?? new Date().toISOString().split('T')[0],
    description: edit?.description ?? '',
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const target = (Number(form.unitPrice) || 0) * (Number(form.totalUnits) || 0);

  const save = async () => {
    setErr('');
    if (form.title.trim().length < 2) { setErr('শিরোনাম দিন'); return; }
    if (!form.unitPrice || Number(form.unitPrice) <= 0) { setErr('শেয়ারের দাম দিন'); return; }
    if (!form.totalUnits || Number(form.totalUnits) <= 0) { setErr('মোট শেয়ার সংখ্যা দিন'); return; }
    setBusy(true);
    try {
      const payload = {
        title: form.title.trim(), unitPrice: Number(form.unitPrice), totalUnits: Number(form.totalUnits),
        currentValue: form.currentValue ? Number(form.currentValue) : 0,
        status: form.status, startedAt: form.startedAt, description: form.description,
      };
      if (edit) await apiClient.patch(`/share-projects/${edit.id}`, payload);
      else      await apiClient.post('/share-projects', payload);
      onSaved();
    } catch (e: unknown) {
      setErr((e as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message ?? 'সেভ করা যায়নি');
    } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl bg-card p-6 shadow-xl" onClick={e => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold">{edit ? 'প্রজেক্ট সম্পাদনা' : 'নতুন শেয়ার প্রজেক্ট'}</h3>
          <button onClick={onClose}><X className="h-5 w-5 text-muted-foreground" /></button>
        </div>
        {err && <div className="mb-3 rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{err}</div>}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1.5 sm:col-span-2">
            <span className="text-xs font-medium text-muted-foreground">প্রজেক্টের নাম</span>
            <input className={inputCls} placeholder="যেমন: অলুয়া বাজার মার্কেট" value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">প্রতি শেয়ারের দাম (৳)</span>
            <input type="number" className={inputCls} value={form.unitPrice}
              onChange={e => setForm(f => ({ ...f, unitPrice: e.target.value }))} />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">মোট শেয়ার সংখ্যা</span>
            <input type="number" className={inputCls} placeholder="যেমন: ৫০" value={form.totalUnits}
              onChange={e => setForm(f => ({ ...f, totalUnits: e.target.value }))} />
          </label>
          <div className="sm:col-span-2 rounded-xl bg-muted/40 border px-3 py-2 text-sm">
            মোট লক্ষ্য: <span className="font-semibold">{formatCurrency(target)}</span>
          </div>
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">বর্তমান মূল্য (৳)</span>
            <input type="number" className={inputCls} placeholder="খালি = ০" value={form.currentValue}
              onChange={e => setForm(f => ({ ...f, currentValue: e.target.value }))} />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">শুরুর তারিখ</span>
            <input type="date" className={inputCls} value={form.startedAt}
              onChange={e => setForm(f => ({ ...f, startedAt: e.target.value }))} />
          </label>
          <label className="space-y-1.5 sm:col-span-2">
            <span className="text-xs font-medium text-muted-foreground">অবস্থা</span>
            <select className={inputCls} value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
              {Object.entries(STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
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

// ── Settle (sell/close) modal ──────────────────────────────────────────────────
function SettleModal({ project, onClose, onSaved }: { project: ProjectDetail; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    saleAmount: String(project.currentValue || project.raised || ''),
    mode: 'CASH',
    asOfDate: new Date().toISOString().split('T')[0],
    note: '',
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const sale = Number(form.saleAmount) || 0;
  const profit = sale - project.raised;

  const save = async () => {
    setErr('');
    if (!form.saleAmount || sale < 0) { setErr('বিক্রি/নিষ্পত্তির পরিমাণ দিন'); return; }
    setBusy(true);
    try {
      await apiClient.post(`/share-projects/${project.id}/settle`, {
        saleAmount: sale, mode: form.mode, asOfDate: form.asOfDate, note: form.note,
      });
      onSaved();
    } catch (e: unknown) {
      setErr((e as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message ?? 'নিষ্পত্তি করা যায়নি');
    } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-card p-6 shadow-xl" onClick={e => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold">প্রজেক্ট নিষ্পত্তি / বিক্রি</h3>
          <button onClick={onClose}><X className="h-5 w-5 text-muted-foreground" /></button>
        </div>
        {err && <div className="mb-3 rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{err}</div>}
        <div className="space-y-3">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">বিক্রি / চূড়ান্ত মূল্য (৳)</span>
            <input type="number" className={inputCls} value={form.saleAmount}
              onChange={e => setForm(f => ({ ...f, saleAmount: e.target.value }))} />
          </label>
          <div className="rounded-xl bg-muted/40 border px-3 py-2 text-sm">
            মোট উত্তোলিত: <b>{formatCurrency(project.raised)}</b> · মোট {profit >= 0 ? 'লাভ' : 'ক্ষতি'}:{' '}
            <b className={profit >= 0 ? 'text-emerald-600' : 'text-red-600'}>{formatCurrency(Math.abs(profit))}</b>
          </div>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">লভ্যাংশ কোথায় যাবে</span>
            <select className={inputCls} value={form.mode} onChange={e => setForm(f => ({ ...f, mode: e.target.value }))}>
              <option value="CASH">নগদ ফেরত</option>
              <option value="SAVINGS">সঞ্চয়ে যোগ</option>
              <option value="REINVEST">পুনঃবিনিয়োগ</option>
            </select>
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">তারিখ</span>
            <input type="date" className={inputCls} value={form.asOfDate}
              onChange={e => setForm(f => ({ ...f, asOfDate: e.target.value }))} />
          </label>
          <p className="text-[11px] text-muted-foreground">নিষ্পত্তি করলে প্রজেক্ট "বন্ধ" হবে ও প্রত্যেকের প্রাপ্য স্থায়ীভাবে রেকর্ড হবে।</p>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-xl border px-4 py-2 text-sm font-medium hover:bg-muted">বাতিল</button>
          <button onClick={save} disabled={busy}
            className="rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60">
            {busy ? 'হিসাব হচ্ছে…' : 'নিষ্পত্তি করুন'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Project detail + holdings modal ────────────────────────────────────────────
function ProjectDetailModal({ projectId, onClose }: { projectId: string; onClose: () => void }) {
  const qc = useQueryClient();
  const members = useMembers();
  const { data, isLoading } = useQuery({
    queryKey: ['share-projects', projectId],
    queryFn: async () => (await apiClient.get(`/share-projects/${projectId}`)).data.data as ProjectDetail,
    retry: false,
  });
  const [memberId, setMemberId] = useState('');
  const [units, setUnits] = useState('');
  const [amount, setAmount] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [settleOpen, setSettleOpen] = useState(false);

  const refresh = () => qc.invalidateQueries({ queryKey: ['share-projects'] });

  const add = async () => {
    setErr('');
    if (!memberId) { setErr('সদস্য নির্বাচন করুন'); return; }
    if ((!units || Number(units) === 0) && (!amount || Number(amount) === 0)) { setErr('শেয়ার অথবা টাকা দিন'); return; }
    setBusy(true);
    try {
      await apiClient.post(`/share-projects/${projectId}/holdings`, {
        memberId, units: Number(units || 0), amountPaid: Number(amount || 0),
      });
      setMemberId(''); setUnits(''); setAmount('');
      refresh();
    } catch (e: unknown) {
      setErr((e as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message ?? 'যোগ করা যায়নি');
    } finally { setBusy(false); }
  };

  const editHolding = async (h: Holding) => {
    const u = window.prompt(`${h.fullName} — শেয়ার সংখ্যা:`, String(h.units));
    if (u === null) return;
    const p = window.prompt(`${h.fullName} — মোট পরিশোধিত (৳):`, String(h.amountPaid));
    if (p === null) return;
    await apiClient.patch(`/share-projects/holdings/${h.id}`, { units: Number(u), amountPaid: Number(p) });
    refresh();
  };
  const removeHolding = async (h: Holding) => {
    if (!window.confirm(`${h.fullName} এর অংশ মুছবেন?`)) return;
    await apiClient.delete(`/share-projects/holdings/${h.id}`);
    refresh();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-card p-6 shadow-xl" onClick={e => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold">{data?.title ?? 'প্রজেক্ট'} — অংশীদার</h3>
          <button onClick={onClose}><X className="h-5 w-5 text-muted-foreground" /></button>
        </div>

        {isLoading ? <div className="h-40 animate-pulse rounded-xl bg-muted" /> : data && (
          <>
            <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4 text-center">
              <div className="rounded-xl border p-3"><p className="text-[11px] text-muted-foreground">শেয়ারের দাম</p><p className="font-bold">{formatCurrency(data.unitPrice)}</p></div>
              <div className="rounded-xl border p-3"><p className="text-[11px] text-muted-foreground">শেয়ার বিক্রি</p><p className="font-bold">{data.soldUnits} / {data.totalUnits}</p></div>
              <div className="rounded-xl border p-3"><p className="text-[11px] text-muted-foreground">উত্তোলিত</p><p className="font-bold">{formatCurrency(data.raised)}</p></div>
              <div className="rounded-xl border p-3"><p className="text-[11px] text-muted-foreground">বর্তমান মূল্য</p><p className="font-bold text-primary">{formatCurrency(data.currentValue)}</p></div>
            </div>

            {/* Add holding (hidden once settled) */}
            {!data.settlement && (
            <div className="mb-4 rounded-xl border bg-muted/30 p-4">
              <p className="mb-2 text-xs font-semibold text-muted-foreground">শেয়ার / পরিশোধ যোগ করুন</p>
              {err && <div className="mb-2 rounded-lg bg-red-50 border border-red-200 px-3 py-1.5 text-xs text-red-700">{err}</div>}
              <div className="grid gap-2 sm:grid-cols-4">
                <select className={`${inputCls} sm:col-span-2`} value={memberId} onChange={e => setMemberId(e.target.value)}>
                  <option value="">সদস্য নির্বাচন…</option>
                  {(members.data ?? []).map(m => <option key={m.id} value={m.id}>{m.fullName} ({m.membershipNo})</option>)}
                </select>
                <input type="number" className={inputCls} placeholder="শেয়ার" value={units} onChange={e => setUnits(e.target.value)} />
                <input type="number" className={inputCls} placeholder="পরিশোধ ৳" value={amount} onChange={e => setAmount(e.target.value)} />
              </div>
              <div className="mt-2 flex justify-end">
                <button onClick={add} disabled={busy}
                  className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60">
                  {busy ? '…' : 'যোগ করুন'}
                </button>
              </div>
              <p className="mt-1.5 text-[11px] text-muted-foreground">একই সদস্যকে আবার যোগ করলে শেয়ার/টাকা যুক্ত হবে (কিস্তি)।</p>
            </div>
            )}

            {/* Holdings table */}
            {data.holdings.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">এখনো কোনো অংশীদার নেই।</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b text-left text-xs text-muted-foreground">
                    <th className="py-2 pr-2">সদস্য</th>
                    <th className="py-2 px-2 text-right">শেয়ার</th>
                    <th className="py-2 px-2 text-right">পরিশোধিত</th>
                    <th className="py-2 px-2 text-right">বকেয়া</th>
                    <th className="py-2 px-2 text-right">মালিকানা</th>
                    <th className="py-2 px-2 text-right">বর্তমান মূল্য</th>
                    <th className="py-2 pl-2 text-right"></th>
                  </tr></thead>
                  <tbody>
                    {data.holdings.map(h => (
                      <tr key={h.id} className="border-b last:border-0">
                        <td className="py-2 pr-2">{h.fullName} <span className="text-xs text-muted-foreground">({h.membershipNo})</span></td>
                        <td className="py-2 px-2 text-right">{h.units}{h.paidUnits < h.units && <span className="text-xs text-muted-foreground"> ({h.paidUnits.toFixed(1)} পরি.)</span>}</td>
                        <td className="py-2 px-2 text-right">{formatCurrency(h.amountPaid)}</td>
                        <td className={`py-2 px-2 text-right ${h.due > 0 ? 'text-amber-600' : 'text-muted-foreground'}`}>{formatCurrency(h.due)}</td>
                        <td className="py-2 px-2 text-right font-semibold text-primary">{h.ownershipPercent.toFixed(2)}%</td>
                        <td className="py-2 px-2 text-right font-semibold">{formatCurrency(h.currentValue)}</td>
                        <td className="py-2 pl-2 text-right whitespace-nowrap">
                          <button onClick={() => editHolding(h)} className="rounded p-1 text-muted-foreground hover:text-primary"><Pencil className="h-3.5 w-3.5" /></button>
                          <button onClick={() => removeHolding(h)} className="rounded p-1 text-muted-foreground hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Settlement / sell */}
            {data.settlement ? (
              <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold">নিষ্পত্তি সম্পন্ন · {SETTLE_MODE[data.settlement.mode] ?? data.settlement.mode}</span>
                  <span className="text-xs text-muted-foreground">{data.settlement.asOfDate}</span>
                </div>
                <div className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                  <span>বিক্রি: <b>{formatCurrency(data.settlement.saleAmount)}</b></span>
                  <span>মূলধন: <b>{formatCurrency(data.settlement.totalCapital)}</b></span>
                  <span>মোট লাভ: <b className={data.settlement.totalProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}>{formatCurrency(data.settlement.totalProfit)}</b></span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b text-left text-xs text-muted-foreground">
                      <th className="py-1.5 pr-2">সদস্য</th>
                      <th className="py-1.5 px-2 text-right">মূলধন</th>
                      <th className="py-1.5 px-2 text-right">লাভ</th>
                      <th className="py-1.5 pl-2 text-right">মোট প্রাপ্য</th>
                    </tr></thead>
                    <tbody>
                      {data.settlement.entries.map(e => (
                        <tr key={e.memberId} className="border-b last:border-0">
                          <td className="py-1.5 pr-2">{e.fullName} <span className="text-xs text-muted-foreground">({e.membershipNo})</span></td>
                          <td className="py-1.5 px-2 text-right">{formatCurrency(e.capital)}</td>
                          <td className={`py-1.5 px-2 text-right ${e.profit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{formatCurrency(e.profit)}</td>
                          <td className="py-1.5 pl-2 text-right font-semibold">{formatCurrency(e.payout)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : data.holdings.length > 0 ? (
              <div className="mt-5 flex justify-end">
                <button onClick={() => setSettleOpen(true)}
                  className="rounded-xl border border-primary px-4 py-2 text-sm font-semibold text-primary hover:bg-primary/5">
                  প্রজেক্ট নিষ্পত্তি / বিক্রি
                </button>
              </div>
            ) : null}
          </>
        )}

        {settleOpen && data && (
          <SettleModal project={data} onClose={() => setSettleOpen(false)}
            onSaved={() => { refresh(); setSettleOpen(false); }} />
        )}
      </div>
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────────
export function ShareProjectsPage() {
  const qc = useQueryClient();
  const list = useQuery({
    queryKey: ['share-projects', 'list'],
    queryFn: async () => (await apiClient.get('/share-projects')).data.data as Project[],
    retry: false,
  });
  const [modal, setModal] = useState<{ open: boolean; edit: Project | null }>({ open: false, edit: null });
  const [detailId, setDetailId] = useState<string | null>(null);

  const refresh = () => { qc.invalidateQueries({ queryKey: ['share-projects'] }); setModal({ open: false, edit: null }); };

  const updateValue = async (p: Project) => {
    const v = window.prompt(`"${p.title}" এর নতুন বর্তমান মূল্য (৳):`, String(p.currentValue));
    if (v === null) return;
    if (!Number.isFinite(Number(v)) || Number(v) < 0) return;
    await apiClient.patch(`/share-projects/${p.id}/value`, { currentValue: Number(v) });
    qc.invalidateQueries({ queryKey: ['share-projects'] });
  };
  const remove = async (p: Project) => {
    if (!window.confirm(`"${p.title}" মুছে ফেলবেন? সব অংশীদারও মুছে যাবে।`)) return;
    await apiClient.delete(`/share-projects/${p.id}`);
    qc.invalidateQueries({ queryKey: ['share-projects'] });
  };

  const rows = list.data ?? [];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold"><Layers className="h-6 w-6" />শেয়ার প্রজেক্ট</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">নির্দিষ্ট বিনিয়োগে সদস্যরা ইচ্ছামতো শেয়ার কেনে — সাধারণ তহবিল থেকে আলাদা</p>
        </div>
        <button onClick={() => setModal({ open: true, edit: null })}
          className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
          <Plus className="h-4 w-4" />নতুন প্রজেক্ট
        </button>
      </div>

      {list.isLoading ? <div className="h-24 animate-pulse rounded-2xl bg-muted" /> : rows.length === 0 ? (
        <div className="rounded-2xl border bg-card p-10 text-center text-sm text-muted-foreground">এখনো কোনো শেয়ার প্রজেক্ট নেই।</div>
      ) : (
        <div className="grid gap-4">
          {rows.map(p => {
            const sm = STATUS_META[p.status] ?? STATUS_META.FUNDING;
            const pct = p.totalUnits > 0 ? Math.min(100, (p.soldUnits / p.totalUnits) * 100) : 0;
            return (
              <div key={p.id} className="rounded-2xl border bg-card p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold">{p.title}</h3>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${sm.cls}`}>{sm.label}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      প্রতি শেয়ার {formatCurrency(p.unitPrice)} · মোট {p.totalUnits} শেয়ার · লক্ষ্য {formatCurrency(p.targetAmount)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button title="মূল্য আপডেট" onClick={() => updateValue(p)} className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-primary"><RefreshCw className="h-4 w-4" /></button>
                    <button title="সম্পাদনা" onClick={() => setModal({ open: true, edit: p })} className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-primary"><Pencil className="h-4 w-4" /></button>
                    <button title="মুছুন" onClick={() => remove(p)} className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>

                {/* progress */}
                <div className="mt-3">
                  <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                    <span>{p.soldUnits} / {p.totalUnits} শেয়ার বিক্রি · {p.holderCount} জন</span>
                    <span>উত্তোলিত {formatCurrency(p.raised)}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-4 text-sm">
                    <span>বর্তমান মূল্য <span className="font-semibold text-primary">{formatCurrency(p.currentValue)}</span></span>
                    <span className={`flex items-center gap-1 font-semibold ${p.gain >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {p.gain >= 0 ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                      {formatCurrency(Math.abs(p.gain))}
                    </span>
                  </div>
                  <button onClick={() => setDetailId(p.id)}
                    className="flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-medium hover:bg-muted">
                    <Users className="h-4 w-4" />অংশীদার ও শেয়ার
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modal.open && <ProjectModal edit={modal.edit} onClose={() => setModal({ open: false, edit: null })} onSaved={refresh} />}
      {detailId && <ProjectDetailModal projectId={detailId} onClose={() => setDetailId(null)} />}
    </div>
  );
}
