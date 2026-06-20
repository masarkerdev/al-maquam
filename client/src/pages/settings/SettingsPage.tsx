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
}

// ── Defaults (shown until the backend responds) ───────────────────────────────
const DEFAULTS: FoundationSettings = {
  name:        'Al Maqam Foundation',
  address:     '',
  phone:       '',
  email:       '',
  monthlyRate: 5000,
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

// ── Contribution Section (monthly rate only) ───────────────────────────────────
function ContributionSection() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useSettings();
  const [rate,  setRate]  = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  if (isLoading) return <FormSkeleton rows={1} />;
  const current = rate ?? data?.monthlyRate ?? DEFAULTS.monthlyRate;

  const handleSave = async () => {
    setError('');
    try {
      // Only send monthlyRate — leaves foundation info untouched.
      await apiClient.put('/settings', { monthlyRate: current });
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

      <Field label="Monthly Contribution Rate (BDT)">
        <input type="number" min="0" className={inputCls}
          value={current}
          onChange={e => setRate(Number(e.target.value))} />
      </Field>

      <p className="rounded-xl bg-muted/40 border px-4 py-3 text-sm text-muted-foreground">
        This rate is used as the <span className="font-medium text-foreground">default amount</span> when
        you generate monthly contributions. You can still override it for any single month at generation time.
      </p>

      <SaveButton saved={saved} onClick={handleSave} />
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
