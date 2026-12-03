import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Menu, Bell, Search, ChevronDown, User, KeyRound, LogOut, X, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { apiClient } from '@/api/client';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';
import { ROLE_LABELS, ROLE_COLORS } from '@/lib/constants';
import { getInitials } from '@/lib/utils';

// ── Breadcrumb ────────────────────────────────────────────────────────────────

const ROUTE_LABELS: Record<string, string> = {
  '/dashboard':        'ড্যাশবোর্ড',
  '/members':          'সদস্য',
  '/contributions':    'চাঁদা',
  '/payment-requests': 'পেমেন্ট অনুরোধ',
  '/expenses':         'খরচ',
  '/donations':        'অনুদান',
  '/notices':          'নোটিশ',
  '/meetings':         'সভা',
  '/reports':          'রিপোর্ট',
  '/settings':         'সেটিংস',
  '/users':            'ইউজার অ্যাকাউন্ট',
};

function Breadcrumb() {
  const { pathname } = useLocation();
  const base = '/' + pathname.split('/')[1];
  const label = ROUTE_LABELS[base] ?? 'পেইজ';

  return (
    <div className="flex items-center gap-1.5 text-sm">
      <span className="text-muted-foreground">আল মাকাম</span>
      <span className="text-muted-foreground">/</span>
      <span className="font-medium text-foreground">{label}</span>
    </div>
  );
}

// ── Avatar (photo if available, else initials) ────────────────────────────────

function Avatar({ photoUrl, initials, name, size }: {
  photoUrl?: string | null;
  initials: string;
  name: string;
  size: 'sm' | 'md';
}) {
  const dim = size === 'sm' ? 'h-8 w-8 text-xs' : 'h-9 w-9 text-sm';
  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={name}
        className={cn('shrink-0 rounded-full object-cover', dim)}
      />
    );
  }
  return (
    <div className={cn(
      'flex shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-semibold',
      dim,
    )}>
      {initials}
    </div>
  );
}

// ── Change Password Modal ─────────────────────────────────────────────────────

function ChangePasswordModal({ onClose }: { onClose: () => void }) {
  const [current, setCurrent] = useState('');
  const [next,    setNext]    = useState('');
  const [confirm, setConfirm] = useState('');
  const [show,    setShow]    = useState(false);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');
  const [done,    setDone]    = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (next.length < 8) { setError('নতুন পাসওয়ার্ড অন্তত ৮ অক্ষরের হতে হবে'); return; }
    if (next !== confirm) { setError('নতুন পাসওয়ার্ড দুটো মিলছে না'); return; }

    setLoading(true);
    try {
      await apiClient.post('/auth/change-password', {
        currentPassword: current,
        newPassword:     next,
      });
      setDone(true);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      setError(msg ?? 'পাসওয়ার্ড পরিবর্তন ব্যর্থ হয়েছে');
    } finally {
      setLoading(false);
    }
  };

  const inputCls = "w-full h-10 rounded-xl border border-input bg-background px-3 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-card shadow-xl animate-fade-in">

        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">পাসওয়ার্ড পরিবর্তন</h2>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-muted text-muted-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>

        {done ? (
          <div className="p-6 text-center space-y-3">
            <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto" />
            <p className="font-semibold text-foreground">পাসওয়ার্ড পরিবর্তন হয়েছে</p>
            <p className="text-sm text-muted-foreground">
              আপনার পাসওয়ার্ড সফলভাবে আপডেট হয়েছে।
            </p>
            <button
              onClick={onClose}
              className="mt-2 w-full rounded-xl bg-primary text-primary-foreground py-2.5 text-sm font-semibold hover:bg-primary/90"
            >
              সম্পন্ন
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                বর্তমান পাসওয়ার্ড
              </label>
              <input
                type={show ? 'text' : 'password'}
                className={inputCls}
                value={current}
                onChange={e => setCurrent(e.target.value)}
                autoComplete="current-password"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                নতুন পাসওয়ার্ড
              </label>
              <input
                type={show ? 'text' : 'password'}
                className={inputCls}
                value={next}
                onChange={e => setNext(e.target.value)}
                autoComplete="new-password"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                নতুন পাসওয়ার্ড নিশ্চিত করুন
              </label>
              <input
                type={show ? 'text' : 'password'}
                className={inputCls}
                value={confirm}
                onChange={e => setConfirm(e.target.value)}
                autoComplete="new-password"
              />
            </div>

            <button
              type="button"
              onClick={() => setShow(s => !s)}
              className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
            >
              {show ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {show ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
            </button>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl border py-2.5 text-sm font-medium hover:bg-muted"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={loading || !current || !next || !confirm}
                className="flex-1 rounded-xl bg-primary text-primary-foreground py-2.5 text-sm font-semibold hover:bg-primary/90 disabled:opacity-60"
              >
                {loading ? 'সংরক্ষণ হচ্ছে…' : 'পাসওয়ার্ড আপডেট'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

// ── User dropdown ─────────────────────────────────────────────────────────────

function UserMenu() {
  const [open, setOpen] = useState(false);
  const [showChangePw, setShowChangePw] = useState(false);
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  if (!user) return null;

  const displayName = user.memberProfile?.fullName ?? user.email;
  const initials    = getInitials(displayName);
  const photoUrl    = user.memberProfile?.photoUrl ?? '';

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-muted transition-colors"
      >
        <Avatar photoUrl={photoUrl} initials={initials} name={displayName} size="sm" />
        <div className="hidden md:block text-left">
          <p className="text-sm font-medium leading-none">{displayName}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">{user.email}</p>
        </div>
        <ChevronDown className={cn('h-4 w-4 text-muted-foreground transition-transform', open && 'rotate-180')} />
      </button>

      {/* Dropdown */}
      {open && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 top-full z-20 mt-1.5 w-56 rounded-lg border bg-popover shadow-lg animate-fade-in">
            {/* Header */}
            <div className="flex items-center gap-3 border-b px-4 py-3">
              <Avatar photoUrl={photoUrl} initials={initials} name={displayName} size="md" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{displayName}</p>
                <span className={cn(
                  'inline-block rounded-full px-2 py-0.5 text-[10px] font-medium',
                  ROLE_COLORS[user.role],
                )}>
                  {ROLE_LABELS[user.role]}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="p-1">
              <button
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted transition-colors"
                onClick={() => { setOpen(false); navigate('/dashboard?edit=profile'); }}
              >
                <User className="h-4 w-4 text-muted-foreground" />
                আমার প্রোফাইল
              </button>
              <button
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted transition-colors"
                onClick={() => { setOpen(false); setShowChangePw(true); }}
              >
                <KeyRound className="h-4 w-4 text-muted-foreground" />
                পাসওয়ার্ড পরিবর্তন
              </button>
              <div className="my-1 border-t" />
              <button
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors"
                onClick={() => { setOpen(false); logout(); }}
              >
                <LogOut className="h-4 w-4" />
                লগ আউট
              </button>
            </div>
          </div>
        </>
      )}

      {showChangePw && <ChangePasswordModal onClose={() => setShowChangePw(false)} />}
    </div>
  );
}

// ── Main Navbar ───────────────────────────────────────────────────────────────

interface NavbarProps {
  onMenuClick?: () => void;
}

export function Navbar({ onMenuClick }: NavbarProps) {
  return (
    <header className="flex h-16 shrink-0 items-center gap-4 border-b bg-background px-4 md:px-6">
      {/* Mobile menu toggle */}
      {onMenuClick && (
        <button
          onClick={onMenuClick}
          className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
      )}

      {/* Breadcrumb */}
      <div className="flex-1">
        <Breadcrumb />
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-1">
        {/* Search (stub) */}
        <button className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted transition-colors">
          <Search className="h-4 w-4" />
        </button>

        {/* Notifications (stub) */}
        <button className="relative flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted transition-colors">
          <Bell className="h-4 w-4" />
          {/* Unread dot */}
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-brand" />
        </button>

        <div className="mx-2 h-6 w-px bg-border" />

        <UserMenu />
      </div>
    </header>
  );
}
