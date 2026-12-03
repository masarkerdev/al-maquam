/**
 * Reports hub — tabbed navigation to all 5 report types.
 * Staff only (enforced by ProtectedRoute).
 */
import { useState } from 'react';
import {
  Users, CalendarDays, TrendingUp,
  Receipt, AlertTriangle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { MemberWiseReportPage } from './MemberWiseReportPage';
import { MonthlyReportPage }    from './MonthlyReportPage';
import { YearlyReportPage }     from './YearlyReportPage';
import { ExpenseReportPage }    from './ExpenseReportPage';
import { DueReportPage }        from './DueReportPage';

// ── Tab definitions ────────────────────────────────────────────────────────────

const TABS = [
  {
    id:    'member-wise',
    label: 'সদস্যভিত্তিক',
    icon:  Users,
    desc:  'প্রতি সদস্যের চাঁদার সারসংক্ষেপ',
    page:  MemberWiseReportPage,
  },
  {
    id:    'monthly',
    label: 'মাসিক রিপোর্ট',
    icon:  CalendarDays,
    desc:  'এক মাসের চাঁদার অবস্থা',
    page:  MonthlyReportPage,
  },
  {
    id:    'yearly',
    label: 'বার্ষিক রিপোর্ট',
    icon:  TrendingUp,
    desc:  '১২ মাসের ধারা + সদস্য বিভাজন',
    page:  YearlyReportPage,
  },
  {
    id:    'expense',
    label: 'খরচ রিপোর্ট',
    icon:  Receipt,
    desc:  'ফিল্টার সহ সম্পূর্ণ খরচের তালিকা',
    page:  ExpenseReportPage,
  },
  {
    id:    'due',
    label: 'বকেয়া রিপোর্ট',
    icon:  AlertTriangle,
    desc:  'বকেয়া আছে এমন সদস্যরা',
    page:  DueReportPage,
  },
] as const;

type TabId = typeof TABS[number]['id'];

// ── Page ──────────────────────────────────────────────────────────────────────

export function ReportsPage() {
  const [active, setActive] = useState<TabId>('member-wise');
  const ActivePage = TABS.find(t => t.id === active)!.page;

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">রিপোর্ট</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          ফাউন্ডেশনের রিপোর্ট তৈরি, দেখুন ও ডাউনলোড করুন। সব রিপোর্ট PDF ও Excel-এ ডাউনলোড করা যায়।
        </p>
      </div>

      {/* Tab bar */}
      <div className="flex flex-wrap gap-2">
        {TABS.map(tab => {
          const Icon = tab.icon;
          const isActive = active === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActive(tab.id)}
              className={cn(
                'group flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium',
                'border transition-all duration-150',
                isActive
                  ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                  : 'bg-card text-muted-foreground border-border hover:bg-muted hover:text-foreground',
              )}
            >
              <Icon className={cn('h-4 w-4', isActive ? '' : 'text-muted-foreground group-hover:text-foreground')} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Active tab description */}
      <div className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5">
        {(() => {
          const t = TABS.find(t => t.id === active)!;
          const Icon = t.icon;
          return (
            <>
              <Icon className="h-4 w-4 text-blue-600 shrink-0" />
              <p className="text-sm text-blue-800">
                <span className="font-semibold">{t.label}</span>
                {' — '}{t.desc}
              </p>
            </>
          );
        })()}
      </div>

      {/* Report page */}
      <ActivePage />

    </div>
  );
}
