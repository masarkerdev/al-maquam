/**
 * Activity feed — last 10 audit log entries from the backend.
 * Maps action codes to icons and colour pills.
 */
import {
  Plus, Pencil, Trash2, LogIn, LogOut,
  CheckCircle2, XCircle, Activity,
} from 'lucide-react';
import { formatDate } from '@/lib/utils';
import type { ActivityLogEntry } from '@/types/dashboard.types';

// ── Action metadata ────────────────────────────────────────────────────────────

const ACTION_META: Record<string, {
  label: string;
  icon:  React.ElementType;
  cls:   string;
}> = {
  CREATE:  { label: 'তৈরি',        icon: Plus,          cls: 'bg-emerald-100 text-emerald-700' },
  UPDATE:  { label: 'হালনাগাদ',    icon: Pencil,        cls: 'bg-blue-100 text-blue-700'       },
  DELETE:  { label: 'মুছে ফেলা',   icon: Trash2,        cls: 'bg-red-100 text-red-600'         },
  LOGIN:   { label: 'লগইন',        icon: LogIn,         cls: 'bg-slate-100 text-slate-600'     },
  LOGOUT:  { label: 'লগআউট',       icon: LogOut,        cls: 'bg-slate-100 text-slate-500'     },
  APPROVE: { label: 'অনুমোদিত',    icon: CheckCircle2,  cls: 'bg-green-100 text-green-700'     },
  REJECT:  { label: 'প্রত্যাখ্যাত', icon: XCircle,       cls: 'bg-red-100 text-red-600'         },
};

const ENTITY_LABELS: Record<string, string> = {
  Contribution: 'চাঁদা',
  Expense:      'খরচ',
  User:         'ইউজার',
  Member:       'সদস্য',
  Donation:     'অনুদান',
  Notice:       'নোটিশ',
  Meeting:      'সভা',
  Seed:         'সিস্টেম',
};

// ── Single activity row ────────────────────────────────────────────────────────

function ActivityRow({ entry }: { entry: ActivityLogEntry }) {
  const meta    = ACTION_META[entry.action] ?? { label: entry.action, icon: Activity, cls: 'bg-gray-100 text-gray-600' };
  const Icon    = meta.icon;
  const entity  = ENTITY_LABELS[entry.entity] ?? entry.entity;
  const actor   = entry.user?.email?.split('@')[0] ?? 'সিস্টেম';

  return (
    <div className="flex items-start gap-3 py-3 first:pt-0 last:pb-0 border-b last:border-0">
      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${meta.cls}`}>
        <Icon className="h-3.5 w-3.5" />
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm text-foreground leading-tight">
          <span className="font-medium">{actor}</span>
          {' '}
          <span className="font-medium">{entity}</span>
          {' '}
          <span className="text-muted-foreground">{meta.label}</span>
          {entry.entityId && (
            <span className="text-muted-foreground text-xs">
              {' '}· <code className="font-mono text-[10px]">{entry.entityId.slice(0, 8)}…</code>
            </span>
          )}
        </p>
        <p className="text-[11px] text-muted-foreground mt-0.5">
          {formatDate(entry.createdAt, { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>

      {/* Action badge */}
      <span className={`shrink-0 self-start rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.cls}`}>
        {meta.label}
      </span>
    </div>
  );
}

// ── Skeleton rows ──────────────────────────────────────────────────────────────

function ActivitySkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-start gap-3 animate-pulse">
          <div className="h-8 w-8 rounded-full bg-muted shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-3/4 rounded bg-muted" />
            <div className="h-2.5 w-1/3 rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

interface RecentActivityProps {
  entries:  ActivityLogEntry[];
  loading?: boolean;
}

export function RecentActivity({ entries, loading }: RecentActivityProps) {
  return (
    <div className="rounded-xl border bg-card shadow-sm">
      <div className="border-b px-5 py-4">
        <p className="text-sm font-semibold text-foreground">সাম্প্রতিক কার্যকলাপ</p>
        <p className="text-xs text-muted-foreground mt-0.5">সর্বশেষ ১০টি কার্যক্রম</p>
      </div>

      <div className="px-5 py-4">
        {loading ? (
          <ActivitySkeleton />
        ) : entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Activity className="h-8 w-8 text-muted-foreground/40 mb-2" />
            <p className="text-sm text-muted-foreground">এখনো কোনো কার্যকলাপ নেই</p>
          </div>
        ) : (
          <div>
            {entries.map((entry) => (
              <ActivityRow key={entry.id} entry={entry} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
