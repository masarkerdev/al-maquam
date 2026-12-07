import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, CreditCard, KeyRound, Save, CheckCircle2 } from 'lucide-react';
import { apiClient } from '@/api/client';
import { useAuthStore } from '@/store/auth.store';

// ── Types ─────────────────────────────────────────────────────────────────────
interface FoundationSettings {
  name:        string;
  address:     string;
  phone:       string;
  email:       string;
  monthlyRate: number;
  investmentCeilingPercent?: number;
}

// ── Defaults (shown until the backend responds) ───────────────────────────────
const DEFAULTS: FoundationSettings = {
  name:        'Al Maqam Foundation',
  address:     '',
  phone:       '',
  email:       '',
  monthlyRate: 5000,
  investmentCeilingPercent: 85,
};

// ── Shared settings query ─────────────────────────────────────────────────────
function useSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const { data } = await apiClient.get('/settings');
      return data.data as FoundationSettings;
    },
    retry: false, // fail fast so the form shows instead of spinning forever
  });
}

// ── Date-effective rate schedule ────────────────────────────────────────────────
interface RatePoint {
  id:             string;
  effectiveYear:  number;
  effectiveMonth: number;
  rate:           number;
  note:           string;
}

const MONTHS_BN = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
];

function useRateSchedule() {
  return useQuery({
    queryKey: ['rate-schedule'],
    queryFn: async () => {
      const { data } = await apiClient.get('/settings/rates');
      return data.data as RatePoint[];
    },
    retry: false,
  });
}

/** Resolve the effective rate for a given year/month from base + schedule. */
function resolveRate(base: number, schedule: RatePoint[], year: number, month: number): number {
  const ym = year * 12 + (month - 1);
  let rate = base;
  const sorted = [...schedule].sort(
    (a, b) => (a.effectiveYear * 12 + a.effectiveMonth) - (b.effectiveYear * 12 + b.effectiveMonth),
  );
  for (const p of sorted) {
    if (p.effectiveYear * 12 + (p.effectiveMonth - 1) <= ym) rate = p.rate;
    else break;
  }
  return rate;
}

const taka = (n: number) => `৳${n.toLocaleString('en-US')}`;

function BackendWarning() {
  return (
    <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
      Couldn't load saved settings — the settings backend may not be live yet.
      You can still edit below, but <span className="font-medium">Save</span> won't work until the backend is deployed.
    </div>
  );
}

// ── Small UI helpers ──────────────────────────────────────────────────────────
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
        {label}
      </label>
      {children}
    </div>
  );
}

const inputCls = "w-full h-10 rounded-xl border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring transition-colors";

function SaveButton({ saved, onClick }: { saved: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className="flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-5 py-2.5 text-sm font-semibold hover:bg-primary/90 transition-colors">
      {saved
        ? <><CheckCircle2 className="h-4 w-4" />Saved!</>
        : <><Save className="h-4 w-4" />Save Changes</>}
    </button>
  );
}

function FormSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-10 rounded-xl bg-muted animate-pulse" />
      ))}
    </div>
  );
}

// ── Foundation Info Section (name / phone / address / email) ───────────────────
function FoundationInfoSection() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useSettings();
  const [form,  setForm]  = useState<FoundationSettings | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  if (isLoading) return <FormSkeleton />;
  const base = data ?? DEFAULTS;
  const current = form ?? base;

  const update = (key: keyof FoundationSettings, value: string) =>
    setForm(f => ({ ...(f ?? current), [key]: value }));

  const handleSave = async () => {
    setError('');
    try {
      // Only send the foundation-info fields — leaves monthlyRate untouched.
      await apiClient.put('/settings', {
        name:    current.name,
        phone:   current.phone,
        address: current.address,
        email:   current.email,
      });
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      setError(msg ?? 'Failed to save settings');
    }
  };

  return (
    <div className="space-y-5">
      {isError && <BackendWarning />}
      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Foundation Name">
          <input className={inputCls} value={current.name}
            onChange={e => update('name', e.target.value)} />
        </Field>
        <Field label="Phone">
          <input className={inputCls} placeholder="01XXXXXXXXX" value={current.phone}
            onChange={e => update('phone', e.target.value)} />
        </Field>
      </div>

      <Field label="Address">
        <input className={inputCls} placeholder="Village, Upazila, District"
          value={current.address} onChange={e => update('address', e.target.value)} />
      </Field>

      <Field label="Email">
        <input type="email" className={inputCls} placeholder="info@almaqam.org"
          value={current.email} onChange={e => update('email', e.target.value)} />
      </Field>

      <SaveButton saved={saved} onClick={handleSave} />
    </div>
  );
}

// ── Contribution Section (date-effective monthly rate) ─────────────────────────
function ContributionSection() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useSettings();
  const sched = useRateSchedule();

  const [rate,  setRate]  = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const now = new Date();
  const [newYear,  setNewYear]  = useState(now.getFullYear());
  const [newMonth, setNewMonth] = useState(now.getMonth() + 1);
  const [newRate,  setNewRate]  = useState<string>('');
  const [rowErr,   setRowErr]   = useState('');
  const [rowBusy,  setRowBusy]  = useState(false);
  const [ceiling,  setCeiling]  = useState<number | null>(null);

  if (isLoading) return <FormSkeleton rows={2} />;

  const baseRate   = rate ?? data?.monthlyRate ?? DEFAULTS.monthlyRate;
  const ceilingPct = ceiling ?? data?.investmentCeilingPercent ?? 85;
  const schedule = sched.data ?? [];
  const effectiveNow = resolveRate(baseRate, schedule, now.getFullYear(), now.getMonth() + 1);

  const handleSaveBase = async () => {
    setError('');
    try {
      await apiClient.put('/settings', { monthlyRate: baseRate, investmentCeilingPercent: ceilingPct });
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      setError(msg ?? 'Failed to save settings');
    }
  };

  const handleAddRate = async () => {
    setRowErr('');
    const amount = Number(newRate);
    if (!Number.isFinite(amount) || amount <= 0) { setRowErr('সঠিক টাকার পরিমাণ দিন'); return; }
    setRowBusy(true);
    try {
      await apiClient.post('/settings/rates', {
        effectiveYear: newYear, effectiveMonth: newMonth, rate: amount,
      });
      queryClient.invalidateQueries({ queryKey: ['rate-schedule'] });
      setNewRate('');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      setRowErr(msg ?? 'যোগ করা যায়নি');
    } finally { setRowBusy(false); }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiClient.delete(`/settings/rates/${id}`);
      queryClient.invalidateQueries({ queryKey: ['rate-schedule'] });
    } catch { /* ignore */ }
  };

  const sortedSchedule = [...schedule].sort(
    (a, b) => (a.effectiveYear * 12 + a.effectiveMonth) - (b.effectiveYear * 12 + b.effectiveMonth),
  );

  return (
    <div className="space-y-6">
      {isError && <BackendWarning />}
      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      {/* Current effective rate */}
      <div className="rounded-xl bg-primary/5 border border-primary/20 px-4 py-3 flex items-center justify-between">
        <span className="text-sm text-muted-foreground">এই মাসে কার্যকর হার</span>
        <span className="text-lg font-bold text-primary">{taka(effectiveNow)}</span>
      </div>

      {/* Base / starting rate */}
      <div className="space-y-3">
        <Field label="শুরুর হার (ভিত্তি) — BDT / মাস">
          <input type="number" min="0" className={inputCls}
            value={baseRate}
            onChange={e => setRate(Number(e.target.value))} />
        </Field>
        <p className="text-xs text-muted-foreground">
          কোনো পরিবর্তন-সূচি কার্যকর হওয়ার আগের মাসগুলোতে এই হার ধরা হয়।
        </p>

        <Field label="বিনিয়োগের সর্বোচ্চ সীমা (হাতে নগদের %)">
          <input type="number" min="1" max="100" className={inputCls}
            value={ceilingPct}
            onChange={e => setCeiling(Number(e.target.value))} />
        </Field>
        <p className="text-xs text-muted-foreground">
          হাতে নগদের এই শতাংশ পর্যন্ত বিনিয়োগ করা যাবে; বাকিটা রিজার্ভ থাকবে (ডিফল্ট ৮৫%)।
        </p>

        <SaveButton saved={saved} onClick={handleSaveBase} />
      </div>

      {/* Rate change schedule */}
      <div className="space-y-3 pt-2 border-t">
        <div>
          <h3 className="text-sm font-semibold">হার পরিবর্তনের সূচি</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            নির্দিষ্ট মাস থেকে নতুন হার কার্যকর করুন। আগের মাসগুলোর হিসাব আগের হারেই থাকবে।
          </p>
        </div>

        {sortedSchedule.length > 0 && (
          <div className="rounded-xl border divide-y">
            {sortedSchedule.map(p => (
              <div key={p.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <span>
                  <span className="font-medium">{MONTHS_BN[p.effectiveMonth - 1]} {p.effectiveYear}</span>
                  <span className="text-muted-foreground"> থেকে</span>
                </span>
                <span className="flex items-center gap-3">
                  <span className="font-semibold">{taka(p.rate)}</span>
                  <button onClick={() => handleDelete(p.id)}
                    className="text-xs text-red-600 hover:text-red-700 hover:underline">মুছুন</button>
                </span>
              </div>
            ))}
          </div>
        )}

        {rowErr && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">{rowErr}</div>
        )}

        {/* Add new effective rate */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 items-end">
          <Field label="মাস">
            <select className={inputCls} value={newMonth}
              onChange={e => setNewMonth(Number(e.target.value))}>
              {MONTHS_BN.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
            </select>
          </Field>
          <Field label="বছর">
            <input type="number" className={inputCls} value={newYear}
              onChange={e => setNewYear(Number(e.target.value))} />
          </Field>
          <Field label="নতুন হার">
            <input type="number" min="0" className={inputCls} placeholder="১০০০০"
              value={newRate} onChange={e => setNewRate(e.target.value)} />
          </Field>
          <button onClick={handleAddRate} disabled={rowBusy}
            className="h-10 rounded-xl bg-primary text-primary-foreground px-4 text-sm font-semibold hover:bg-primary/90 disabled:opacity-60 transition-colors">
            {rowBusy ? '…' : 'যোগ করুন'}
          </button>
        </div>
      </div>

      <p className="rounded-xl bg-muted/40 border px-4 py-3 text-sm text-muted-foreground">
        চাঁদা তৈরির সময় সেই মাসের কার্যকর হার স্বয়ংক্রিয়ভাবে ধরা হয়। যেমন জানুয়ারি ২০২৭ থেকে
        ১০০০০ করলে ২০২৬-এর মাসগুলো আগের হারেই (যেমন ৫০০০) থাকবে।
      </p>
    </div>
  );
}

// ── Change Password Section ───────────────────────────────────────────────────
function ChangePasswordSection() {
  const [form, setForm] = useState({
    currentPassword: '', newPassword: '', confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error,   setError]   = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (form.newPassword !== form.confirmPassword) {
      setError('New passwords do not match');
      return;
    }
    if (form.newPassword.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    setLoading(true);
    try {
      await apiClient.post('/auth/change-password', {
        currentPassword: form.currentPassword,
        newPassword:     form.newPassword,
        confirmPassword: form.confirmPassword,
      });
      setSuccess(true);
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => setSuccess(false), 4000);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      setError(msg ?? 'Failed to change password');
    } finally { setLoading(false); }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />Password changed successfully!
        </div>
      )}

      <Field label="Current Password">
        <input type="password" className={inputCls} required
          placeholder="Enter current password"
          value={form.currentPassword}
          onChange={e => setForm(f => ({ ...f, currentPassword: e.target.value }))} />
      </Field>

      <Field label="New Password">
        <input type="password" className={inputCls} required minLength={8}
          placeholder="Min. 8 characters"
          value={form.newPassword}
          onChange={e => setForm(f => ({ ...f, newPassword: e.target.value }))} />
      </Field>

      <Field label="Confirm New Password">
        <input type="password" className={inputCls} required
          placeholder="Repeat new password"
          value={form.confirmPassword}
          onChange={e => setForm(f => ({ ...f, confirmPassword: e.target.value }))} />
      </Field>

      <button type="submit" disabled={loading}
        className="flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-5 py-2.5 text-sm font-semibold hover:bg-primary/90 disabled:opacity-60 transition-colors">
        {loading ? 'Changing…' : <><KeyRound className="h-4 w-4" />Change Password</>}
      </button>
    </form>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export function SettingsPage() {
  const { user } = useAuthStore();
  const isAdmin  = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';

  const tabs = [
    isAdmin && { id: 'foundation',   label: 'Foundation Info', icon: Building2 },
    isAdmin && { id: 'contribution', label: 'Contribution',    icon: CreditCard },
    { id: 'password', label: 'Change Password', icon: KeyRound },
  ].filter(Boolean) as { id: string; label: string; icon: React.ElementType }[];

  const [active, setActive] = useState(tabs[0]?.id ?? 'password');

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Manage foundation settings and your account
        </p>
      </div>

      <div className="flex gap-6 flex-col lg:flex-row">

        {/* Sidebar tabs */}
        <div className="lg:w-52 shrink-0">
          <nav className="space-y-1">
            {tabs.map(tab => {
              const Icon = tab.icon;
              return (
                <button key={tab.id} onClick={() => setActive(tab.id)}
                  className={`w-full flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-left transition-colors ${
                    active === tab.id
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}>
                  <Icon className="h-4 w-4 shrink-0" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 rounded-2xl border bg-card p-6 shadow-sm">
          {active === 'foundation' && isAdmin && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-6">
                <Building2 className="h-5 w-5 text-muted-foreground" />
                <h2 className="text-base font-semibold">Foundation Information</h2>
              </div>
              <FoundationInfoSection />
            </div>
          )}

          {active === 'contribution' && isAdmin && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-6">
                <CreditCard className="h-5 w-5 text-muted-foreground" />
                <h2 className="text-base font-semibold">Contribution Settings</h2>
              </div>
              <ContributionSection />
            </div>
          )}

          {active === 'password' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-6">
                <KeyRound className="h-5 w-5 text-muted-foreground" />
                <h2 className="text-base font-semibold">Change Password</h2>
              </div>
              <ChangePasswordSection />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
