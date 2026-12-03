/**
 * Member profile hero card.
 * Click on avatar or "Edit Profile" to open edit modal.
 * Also opens the edit modal automatically when the URL has ?edit=profile
 * (used by the navbar "My Profile" link).
 */
import { MapPin, Phone, Calendar, CreditCard, BadgeCheck, Clock, Camera, Pencil, X, Save } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiClient } from '@/api/client';
import { useAuthStore } from '@/store/auth.store';
import { cn, getInitials, formatDate, formatCurrency, toBengaliDigits } from '@/lib/utils';
import { statusLabel } from '@/lib/constants';
import type { MemberDashboardData, MemberDueData } from '@/types/dashboard.types';
import type { AuthUser } from '@/types/auth.types';

const STATUS_STYLES: Record<string, string> = {
  ACTIVE:    'bg-emerald-100 text-emerald-700 border-emerald-200',
  INACTIVE:  'bg-slate-100   text-slate-600   border-slate-200',
  SUSPENDED: 'bg-red-100     text-red-700     border-red-200',
};

const STATUS_DOT: Record<string, string> = {
  ACTIVE:    'bg-emerald-500',
  INACTIVE:  'bg-slate-400',
  SUSPENDED: 'bg-red-500',
};

interface Props {
  user:    AuthUser;
  profile: MemberDashboardData['profile'];
  due?:    MemberDueData;
  loading?: boolean;
}

// ── Edit Profile Modal ─────────────────────────────────────────────────────────
function EditProfileModal({ profile, onClose, onSuccess }: {
  profile: MemberDashboardData['profile'];
  onClose: () => void;
  onSuccess: (photoUrl?: string) => void;
}) {
  const refreshUser = useAuthStore((s) => s.refreshUser);
  const [form, setForm] = useState({
    phone:   profile.phone   ?? '',
    email:   profile.email   ?? '',
    address: profile.address ?? '',
  });
  const [loading,      setLoading]      = useState(false);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [error,        setError]        = useState('');
  const [photoUrl,     setPhotoUrl]     = useState(profile.photoUrl ?? '');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiClient.patch('/members/me/profile', {
        phone:   form.phone   || undefined,
        email:   form.email   || undefined,
        address: form.address || undefined,
      });
      await refreshUser().catch(() => {}); // keep navbar / global user in sync
      onSuccess(photoUrl);
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      setError(msg ?? 'প্রোফাইল আপডেট ব্যর্থ হয়েছে');
    } finally { setLoading(false); }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setPhotoLoading(true);
    const fd = new FormData();
    fd.append('photo', file);
    try {
      // Self-service route — resolves the member from the auth token.
      const { data } = await apiClient.post('/members/me/photo', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      // Response may be { photoUrl } or the full member object — both expose photoUrl.
      const newUrl = data.data?.photoUrl ?? '';
      setPhotoUrl(newUrl);
      // Refresh global user so the navbar avatar updates immediately.
      await refreshUser().catch(() => {});
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      setError(msg ?? 'ছবি আপলোড ব্যর্থ হয়েছে। আবার চেষ্টা করুন।');
    } finally { setPhotoLoading(false); }
  };

  const inputCls = "w-full h-10 rounded-xl border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-2xl bg-card shadow-xl animate-fade-in max-h-[90vh] overflow-y-auto">

        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4 sticky top-0 bg-card">
          <h2 className="text-lg font-semibold">প্রোফাইল সম্পাদনা</h2>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-muted text-muted-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-5">

          {/* Photo Upload */}
          <div className="flex flex-col items-center gap-3">
            <div className="relative group cursor-pointer" onClick={() => fileRef.current?.click()}>
              {photoUrl ? (
                <img src={photoUrl} alt="Profile" className="h-24 w-24 rounded-full object-cover border-4 border-card shadow-lg" />
              ) : (
                <div className="h-24 w-24 rounded-full border-4 border-card shadow-lg bg-primary flex items-center justify-center text-primary-foreground text-3xl font-bold">
                  {getInitials(profile.fullName)}
                </div>
              )}
              <div className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                {photoLoading
                  ? <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  : <Camera className="h-6 w-6 text-white" />
                }
              </div>
            </div>
            <button type="button" onClick={() => fileRef.current?.click()}
              className="text-sm text-primary font-medium hover:underline">
              {photoLoading ? 'আপলোড হচ্ছে…' : 'ছবি পরিবর্তন'}
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden"
              onChange={handlePhotoUpload} />
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
          )}

          {/* Read-only info */}
          <div className="rounded-xl bg-muted/30 p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">পূর্ণ নাম</span>
              <span className="font-medium">{profile.fullName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">সদস্য নম্বর</span>
              <span className="font-mono font-medium">{profile.membershipNo}</span>
            </div>
          </div>

          {/* Editable fields */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">ফোন</label>
            <input className={inputCls} placeholder="01XXXXXXXXX"
              value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">ইমেইল</label>
            <input type="email" className={inputCls} placeholder="your@email.com"
              value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">ঠিকানা</label>
            <input className={inputCls} placeholder="গ্রাম, উপজেলা, জেলা"
              value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 rounded-xl border py-2.5 text-sm font-medium hover:bg-muted">
              বাতিল
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground py-2.5 text-sm font-semibold hover:bg-primary/90 disabled:opacity-60">
              {loading ? 'সংরক্ষণ হচ্ছে…' : <><Save className="h-4 w-4" />সংরক্ষণ করুন</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Skeleton ───────────────────────────────────────────────────────────────────
function Skeleton() {
  return (
    <div className="rounded-2xl border bg-card shadow-sm overflow-hidden animate-pulse">
      <div className="h-28 bg-muted" />
      <div className="px-6 pb-6 pt-0">
        <div className="-mt-10 mb-4 h-20 w-20 rounded-full bg-muted border-4 border-card" />
        <div className="space-y-2">
          <div className="h-6 w-48 rounded bg-muted" />
          <div className="h-4 w-32 rounded bg-muted" />
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[1,2,3,4].map(i => <div key={i} className="h-14 rounded-xl bg-muted" />)}
        </div>
      </div>
    </div>
  );
}

// ── Main Card ──────────────────────────────────────────────────────────────────
export function MemberProfileCard({ user, profile, due, loading }: Props) {
  const [showEdit, setShowEdit] = useState(false);
  const [photoUrl, setPhotoUrl] = useState(profile?.photoUrl ?? user.memberProfile?.photoUrl ?? '');
  const [searchParams, setSearchParams] = useSearchParams();

  // Open the edit modal when navigated here via "My Profile" (?edit=profile)
  useEffect(() => {
    if (searchParams.get('edit') === 'profile') {
      setShowEdit(true);
      const next = new URLSearchParams(searchParams);
      next.delete('edit');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  if (loading) return <Skeleton />;

  const initials    = getInitials(profile.fullName);
  const statusStyle = STATUS_STYLES[profile.status] ?? STATUS_STYLES.INACTIVE;
  const dotStyle    = STATUS_DOT[profile.status]    ?? STATUS_DOT.INACTIVE;

  const infoItems = [
    {
      icon: Calendar,
      label: 'সদস্য যেদিন থেকে',
      value: due?.member.joinDate ? formatDate(due.member.joinDate, { year: 'numeric', month: 'long' }) : '—',
    },
    {
      icon: CreditCard,
      label: 'মাসিক হার',
      value: formatCurrency(profile.monthlyContributionAmount),
    },
    {
      icon: Clock,
      label: 'সক্রিয় মাস',
      value: `${toBengaliDigits(due?.summary?.monthsElapsed ?? 0)} মাস`,
    },
    {
      icon: BadgeCheck,
      label: 'সদস্য আইডি',
      value: profile.membershipNo,
    },
  ];

  return (
    <>
      <div className="rounded-2xl border bg-card shadow-sm overflow-hidden">
        {/* Banner */}
        <div className="h-28 bg-gradient-to-r from-slate-800 via-slate-700 to-slate-800 relative">
          <div className="absolute inset-0 opacity-10"
            style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, #f59e0b 0%, transparent 50%), radial-gradient(circle at 80% 50%, #3b82f6 0%, transparent 50%)' }} />
        </div>

        <div className="px-6 pb-6 pt-0">
          {/* Avatar + Edit button row */}
          <div className="-mt-12 mb-4 flex items-end gap-4">
            <div className="relative shrink-0">
              {photoUrl ? (
                <img src={photoUrl} alt={profile.fullName}
                  className="h-20 w-20 rounded-full border-4 border-card object-cover shadow-lg" />
              ) : (
                <div className="h-20 w-20 rounded-full border-4 border-card shadow-lg bg-primary flex items-center justify-center text-primary-foreground text-2xl font-bold">
                  {initials}
                </div>
              )}
            </div>

            {/* Status badge */}
            <div className="mb-1 flex items-center gap-2">
              <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold', statusStyle)}>
                <span className={cn('h-1.5 w-1.5 rounded-full', dotStyle)} />
                {statusLabel(profile.status)}
              </span>
            </div>

            {/* Edit button */}
            <button
              onClick={() => setShowEdit(true)}
              className="ml-auto mb-1 flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <Pencil className="h-3.5 w-3.5" />প্রোফাইল সম্পাদনা
            </button>
          </div>

          {/* Name + ID */}
          <div className="mb-5">
            <h2 className="text-xl font-bold text-foreground">{profile.fullName}</h2>
            <p className="mt-0.5 font-mono text-sm text-muted-foreground">{profile.membershipNo}</p>
            {profile.email && (
              <p className="mt-1 text-sm text-muted-foreground">{profile.email}</p>
            )}
          </div>

          {/* Info grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {infoItems.map(({ icon: Icon, label, value }) => (
              <div key={label}
                className="rounded-xl border bg-muted/30 px-3 py-3">
                <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                  <Icon className="h-3.5 w-3.5" />
                  <span className="text-[11px] font-medium uppercase tracking-wide">{label}</span>
                </div>
                <p className="text-sm font-semibold text-foreground truncate">{value}</p>
              </div>
            ))}
          </div>

          {/* Contact info */}
          {(profile.phone || profile.address) && (
            <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted-foreground">
              {profile.phone && (
                <span className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" />{profile.phone}
                </span>
              )}
              {profile.address && (
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" />{profile.address}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {showEdit && (
        <EditProfileModal
          profile={{ ...profile, photoUrl }}
          onClose={() => setShowEdit(false)}
          onSuccess={(newPhotoUrl) => {
            if (newPhotoUrl) setPhotoUrl(newPhotoUrl);
          }}
        />
      )}
    </>
  );
}
