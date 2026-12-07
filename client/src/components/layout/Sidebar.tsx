import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { NavLink, useLocation } from 'react-router-dom';
import { apiClient } from '@/api/client';
import {
  LayoutDashboard, Users, CreditCard, Receipt, Heart,
  Bell, CalendarDays, BarChart3, Settings, ShieldCheck,
  ChevronLeft, ChevronRight, LogOut, Layers, Landmark, PieChart,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ROLE_LABELS } from '@/lib/constants';
import { Logo } from '@/components/shared/Logo';
import { useAuthStore } from '@/store/auth.store';

// ── Nav item definition ───────────────────────────────────────────────────────

interface NavItem {
  label:    string;
  href:     string;
  icon:     React.ElementType;
  roles?:   string[];  // undefined = all roles
  badge?:   string;
}

interface NavSection {
  title:  string;
  items:  NavItem[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: 'সারসংক্ষেপ',
    items: [
      { label: 'ড্যাশবোর্ড', href: '/dashboard', icon: LayoutDashboard },
    ],
  },
  {
    title: 'ব্যবস্থাপনা',
    items: [
      { label: 'সদস্য',          href: '/members',          icon: Users,      roles: ['SUPER_ADMIN','ADMIN','ACCOUNTANT'] },
      { label: 'চাঁদা',          href: '/contributions',    icon: CreditCard, roles: ['SUPER_ADMIN','ADMIN','ACCOUNTANT'] },
      { label: 'পেমেন্ট অনুরোধ', href: '/payment-requests', icon: Bell,       roles: ['SUPER_ADMIN','ADMIN','ACCOUNTANT'] },
      { label: 'খরচ',            href: '/expenses',         icon: Receipt,    roles: ['SUPER_ADMIN','ADMIN','ACCOUNTANT'] },
      { label: 'অনুদান',         href: '/donations',        icon: Heart,      roles: ['SUPER_ADMIN','ADMIN','ACCOUNTANT'] },
      { label: 'বিনিয়োগ',        href: '/investments',      icon: Landmark,   roles: ['SUPER_ADMIN','ADMIN'] },
      { label: 'শেয়ার প্রজেক্ট',   href: '/share-projects',   icon: PieChart,   roles: ['SUPER_ADMIN','ADMIN'] },
    ],
  },
  {
    title: 'যোগাযোগ',
    items: [
      { label: 'নোটিশ', href: '/notices',  icon: Bell },
      { label: 'সভা',   href: '/meetings', icon: CalendarDays },
    ],
  },
  {
    title: 'বিশ্লেষণ',
    items: [
      { label: 'রিপোর্ট', href: '/reports', icon: BarChart3, roles: ['SUPER_ADMIN','ADMIN','ACCOUNTANT'] },
    ],
  },
  {
    title: 'প্রশাসন',
    items: [
      { label: 'ইউজার অ্যাকাউন্ট', href: '/users',    icon: ShieldCheck, roles: ['SUPER_ADMIN'] },
      { label: 'সেটিংস',           href: '/settings', icon: Settings,    roles: ['SUPER_ADMIN','ADMIN'] },
    ],
  },
];

// ── Sub-components ────────────────────────────────────────────────────────────

interface SidebarItemProps {
  item:      NavItem;
  collapsed: boolean;
  badge?:    string;
}

function SidebarItem({ item, collapsed, badge }: SidebarItemProps) {
  const Icon = item.icon;
  const displayBadge = badge ?? item.badge;

  return (
    <NavLink
      to={item.href}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium',
          'transition-all duration-150',
          isActive
            ? 'bg-sidebar-active text-sidebar-text-active before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:h-5 before:w-0.5 before:rounded-r before:bg-brand'
            : 'text-sidebar-text hover:bg-sidebar-hover hover:text-slate-200',
          collapsed ? 'justify-center px-2' : '',
        )
      }
      title={collapsed ? item.label : undefined}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {!collapsed && (
        <span className="truncate">{item.label}</span>
      )}
      {!collapsed && displayBadge && (
        <span className="ml-auto rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
          {displayBadge}
        </span>
      )}
    </NavLink>
  );
}

// ── Main Sidebar ──────────────────────────────────────────────────────────────

interface SidebarProps {
  onMobileClose?: () => void;
}

export function Sidebar({ onMobileClose }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);

  // Pending member approval count
  const { data: pendingCount = 0 } = useQuery({
    queryKey: ['pending-members-count'],
    queryFn: async () => {
      try {
        const { data } = await apiClient.get('/members', { params: { status: 'INACTIVE', limit: '1' } });
        return data?.meta?.total ?? 0;
      } catch { return 0; }
    },
    staleTime: 1000 * 60,
    refetchInterval: 1000 * 60,
  });

  // Pending payment requests count
  const { data: paymentRequestCount = 0 } = useQuery({
    queryKey: ['pending-payment-count'],
    queryFn: async () => {
      try {
        const { data } = await apiClient.get('/contributions', { params: { status: 'PARTIAL', limit: '50' } });
        const withRef = (data?.data ?? []).filter((c: { referenceNo?: string }) => c.referenceNo);
        return withRef.length;
      } catch { return 0; }
    },
    staleTime: 1000 * 30,
    refetchInterval: 1000 * 60,
  });
  const { user, logout } = useAuthStore();

  const visibleSections: NavSection[] = NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter(
      (item) => !item.roles || (user && item.roles.includes(user.role))
    ),
  })).filter((s) => s.items.length > 0);

  return (
    <aside
      className={cn(
        'flex h-screen flex-col bg-sidebar-bg border-r border-sidebar-border',
        'transition-all duration-300 ease-in-out',
        collapsed ? 'w-16' : 'w-64',
      )}
    >
      {/* ── Logo ─────────────────────────────────────────────────────────── */}
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-sidebar-border',
          collapsed ? 'justify-center px-2' : 'px-4',
        )}
        onClick={onMobileClose}
      >
        <Logo collapsed={collapsed} />
      </div>

      {/* ── Nav sections ─────────────────────────────────────────────────── */}
      <nav className="flex-1 overflow-y-auto py-4 scrollbar-thin">
        <div className="space-y-6 px-2">
          {visibleSections.map((section) => (
            <div key={section.title}>
              {!collapsed && (
                <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                  {section.title}
                </p>
              )}
              <div className="space-y-0.5">
                {section.items.map((item) => (
                  <SidebarItem
                    key={item.href}
                    item={item}
                    collapsed={collapsed}
                    badge={item.label === 'সদস্য' && pendingCount > 0 ? String(pendingCount) : item.label === 'পেমেন্ট অনুরোধ' && paymentRequestCount > 0 ? String(paymentRequestCount) : undefined}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </nav>

      {/* ── Bottom: user + collapse ──────────────────────────────────────── */}
      <div className="shrink-0 border-t border-sidebar-border p-3 space-y-2">
        {/* User chip */}
        {!collapsed && user && (
          <div className="flex items-center gap-3 rounded-md px-2 py-2 text-sidebar-text">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand text-[11px] font-bold text-white">
              {user.memberProfile?.fullName?.[0] ?? user.email[0].toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-sidebar-text-active">
                {user.memberProfile?.fullName ?? user.email}
              </p>
              <p className="truncate text-[10px] text-sidebar-text">
                {ROLE_LABELS[user.role] ?? user.role}
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center gap-1">
          {/* Logout */}
          <button
            onClick={() => logout()}
            className={cn(
              'flex flex-1 items-center gap-2 rounded-md px-3 py-2 text-xs font-medium',
              'text-sidebar-text hover:bg-sidebar-hover hover:text-red-400 transition-colors',
              collapsed ? 'justify-center' : '',
            )}
            title="লগ আউট"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && 'লগ আউট'}
          </button>

          {/* Collapse toggle */}
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="flex h-8 w-8 items-center justify-center rounded-md text-sidebar-text hover:bg-sidebar-hover hover:text-slate-200 transition-colors"
            title={collapsed ? 'মেনু বড় করুন' : 'মেনু ছোট করুন'}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </aside>
  );
}
