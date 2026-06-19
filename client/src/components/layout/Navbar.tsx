import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Menu, Bell, Search, ChevronDown, User, KeyRound, LogOut } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';
import { ROLE_LABELS, ROLE_COLORS } from '@/lib/constants';
import { getInitials } from '@/lib/utils';

// ── Breadcrumb ────────────────────────────────────────────────────────────────

const ROUTE_LABELS: Record<string, string> = {
  '/dashboard':    'Dashboard',
  '/members':      'Members',
  '/contributions':'Contributions',
  '/expenses':     'Expenses',
  '/donations':    'Donations',
  '/notices':      'Notices',
  '/meetings':     'Meetings',
  '/reports':      'Reports',
  '/settings':     'Settings',
  '/users':        'User Accounts',
};

function Breadcrumb() {
  const { pathname } = useLocation();
  const base = '/' + pathname.split('/')[1];
  const label = ROUTE_LABELS[base] ?? 'Page';

  return (
    <div className="flex items-center gap-1.5 text-sm">
      <span className="text-muted-foreground">Al Maqam</span>
      <span className="text-muted-foreground">/</span>
      <span className="font-medium text-foreground">{label}</span>
    </div>
  );
}

// ── User dropdown ─────────────────────────────────────────────────────────────

function UserMenu() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  if (!user) return null;

  const displayName = user.memberProfile?.fullName ?? user.email;
  const initials    = getInitials(displayName);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-muted transition-colors"
      >
        {/* Avatar */}
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-semibold">
          {initials}
        </div>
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
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-semibold">
                {initials}
              </div>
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
                onClick={() => { setOpen(false); navigate('/dashboard'); }}
              >
                <User className="h-4 w-4 text-muted-foreground" />
                My Profile
              </button>
              <button
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted transition-colors"
                onClick={() => setOpen(false)}
              >
                <KeyRound className="h-4 w-4 text-muted-foreground" />
                Change Password
              </button>
              <div className="my-1 border-t" />
              <button
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors"
                onClick={() => { setOpen(false); logout(); }}
              >
                <LogOut className="h-4 w-4" />
                Log out
              </button>
            </div>
          </div>
        </>
      )}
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
