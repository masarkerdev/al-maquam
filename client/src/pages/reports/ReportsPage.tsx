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
    label: 'Member Wise',
    icon:  Users,
    desc:  'Per-member contribution summary',
    page:  MemberWiseReportPage,
  },
  {
    id:    'monthly',
    label: 'Monthly Report',
    icon:  CalendarDays,
    desc:  'Contribution status for one month',
    page:  MonthlyReportPage,
  },
  {
    id:    'yearly',
    label: 'Yearly Report',
    icon:  TrendingUp,
    desc:  '12-month trend + member breakdown',
    page:  YearlyReportPage,
  },
  {
    id:    'expense',
    label: 'Expense Report',
    icon:  Receipt,
    desc:  'Full expense listing with filters',
    page:  ExpenseReportPage,
  },
  {
    id:    'due',
    label: 'Due Report',
    icon:  AlertTriangle,
    desc:  'Members with outstanding balances',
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
        <h1 className="text-2xl font-bold text-foreground">Reports</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Generate, view, and export foundation reports. All reports support PDF and Excel download.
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
