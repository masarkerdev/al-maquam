/**
 * Member profile hero card.
 * Shows photo (or initials avatar), name, membership number, status,
 * join date, monthly rate, and months of membership.
 */
import { MapPin, Phone, Calendar, CreditCard, BadgeCheck, Clock, Camera } from 'lucide-react';
import { useState, useRef } from 'react';
import { apiClient } from '@/api/client';
import { cn, getInitials, formatDate, formatCurrency } from '@/lib/utils';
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

export function MemberProfileCard({ user, profile, due, loading }: Props) {
  if (loading) return <Skeleton />;

  const initials    = getInitials(profile.fullName);
  const [photoUrl, setPhotoUrl] = useState(user.memberProfile?.photoUrl ?? profile.photoUrl ?? '');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile.id) return;
    const fd = new FormData();
    fd.append('photo', file);
    try {
      const { data } = await apiClient.post(`/members/${profile.id}/photo`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setPhotoUrl(data.data.photoUrl);
    } catch { alert('Photo upload failed. Please try again.'); }
  };
  const statusStyle = STATUS_STYLES[profile.status] ?? STATUS_STYLES.INACTIVE;
  const dotStyle    = STATUS_DOT[profile.status]    ?? STATUS_DOT.INACTIVE;

  const infoItems = [
    {
      icon: Calendar,
      label: 'Member since',
      value: due?.member.joinDate ? formatDate(due.member.joinDate, { year: 'numeric', month: 'long' }) : '—',
    },
    {
      icon: Clock,
      label: 'Months active',
      value: due ? `${due.monthsElapsed} months` : '—',
    },
    {
      icon: CreditCard,
      label: 'Monthly rate',
      value: formatCurrency(profile.monthlyContributionAmount || due?.ratePerMonth || 5000),
    },
    {
      icon: BadgeCheck,
      label: 'Member ID',
      value: profile.membershipNo,
    },
  ];

  return (
    <div className="rounded-2xl border bg-card shadow-sm overflow-hidden">

      {/* Banner */}
      <div className="relative h-28 bg-gradient-to-br from-slate-800 via-slate-700 to-slate-900">
        {/* Decorative dots pattern */}
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage:  'radial-gradient(circle, #fff 1px, transparent 1px)',
            backgroundSize:   '24px 24px',
          }}
        />
        {/* Amber accent stripe */}
        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-brand via-amber-300 to-transparent" />
      </div>

      <div className="px-6 pb-6">
        {/* Avatar — overlaps banner */}
        <div className="-mt-12 mb-4 flex items-end gap-4">
          <div className="relative shrink-0 group cursor-pointer"
            onClick={() => fileInputRef.current?.click()}>
            {photoUrl ? (
              <img
                src={photoUrl}
                alt={profile.fullName}
                className="h-20 w-20 rounded-full border-4 border-card object-cover shadow-lg"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-card bg-primary text-primary-foreground text-xl font-bold shadow-lg">
                {initials}
              </div>
            )}
            {/* Online/status dot */}
            <span
              className={cn(
                'absolute bottom-1 right-1 h-4 w-4 rounded-full border-2 border-card shadow-sm',
                dotStyle,
              )}
            />
          </div>

          {/* Name + status badge */}
          <div className="mb-1 flex-1 min-w-0">
            <h2 className="text-xl font-bold text-foreground truncate">
              {profile.fullName}
            </h2>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className={cn(
                'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                statusStyle,
              )}>
                {profile.status}
              </span>
              <span className="text-xs text-muted-foreground">
                {user.email}
              </span>
            </div>
          </div>
        </div>

        {/* Info grid */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {infoItems.map(({ icon: Icon, label, value }) => (
            <div
              key={label}
              className="rounded-xl bg-muted/50 border border-border/50 px-4 py-3 space-y-1"
            >
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Icon className="h-3.5 w-3.5" />
                <span className="text-[10px] font-semibold uppercase tracking-wider">{label}</span>
              </div>
              <p className="text-sm font-semibold text-foreground truncate">{value}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
