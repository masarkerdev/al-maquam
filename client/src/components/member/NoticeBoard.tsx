/**
 * Member notice board — published notices with priority colour-coding.
 * URGENT = red left border, IMPORTANT = amber, NORMAL = slate.
 */
import { useState } from 'react';
import { Bell, ChevronDown, ChevronUp, Clock, Megaphone } from 'lucide-react';
import { cn, formatDate, toBengaliDigits } from '@/lib/utils';
import type { MemberNotice, NoticePriority } from '@/types/dashboard.types';

// ── Priority config ────────────────────────────────────────────────────────────

const PRIORITY_STYLES: Record<NoticePriority, {
  border: string;
  badge:  string;
  icon:   string;
  dot:    string;
  label:  string;
}> = {
  URGENT: {
    border: 'border-l-red-500',
    badge:  'bg-red-100 text-red-700 border-red-200',
    icon:   'text-red-500',
    dot:    'bg-red-500',
    label:  'জরুরি',
  },
  IMPORTANT: {
    border: 'border-l-amber-400',
    badge:  'bg-amber-100 text-amber-700 border-amber-200',
    icon:   'text-amber-500',
    dot:    'bg-amber-400',
    label:  'গুরুত্বপূর্ণ',
  },
  NORMAL: {
    border: 'border-l-slate-300',
    badge:  'bg-slate-100 text-slate-600 border-slate-200',
    icon:   'text-slate-400',
    dot:    'bg-slate-400',
    label:  'নোটিশ',
  },
};

// ── Skeleton ───────────────────────────────────────────────────────────────────

function Skeleton() {
  return (
    <div className="space-y-3">
      {[1,2,3].map(i => (
        <div key={i} className="border-l-4 border-muted rounded-r-xl bg-muted/20 p-4 animate-pulse"
             style={{ animationDelay: `${i * 80}ms` }}>
          <div className="flex items-start justify-between mb-2">
            <div className="h-4 w-40 rounded bg-muted" />
            <div className="h-4 w-16 rounded bg-muted" />
          </div>
          <div className="h-3 w-full rounded bg-muted mt-1" />
          <div className="h-3 w-3/4 rounded bg-muted mt-1" />
        </div>
      ))}
    </div>
  );
}

// ── Individual notice card ─────────────────────────────────────────────────────

const PREVIEW_LENGTH = 120;

function NoticeCard({ notice }: { notice: MemberNotice }) {
  const [expanded, setExpanded] = useState(false);
  const cfg   = PRIORITY_STYLES[notice.priority];
  const long  = notice.body.length > PREVIEW_LENGTH;
  const body  = long && !expanded
    ? notice.body.slice(0, PREVIEW_LENGTH).trimEnd() + '…'
    : notice.body;

  // Check if notice is expiring soon (within 3 days)
  const expiringSoon = notice.expiresAt
    ? (new Date(notice.expiresAt).getTime() - Date.now()) < 3 * 24 * 60 * 60 * 1000
    : false;

  return (
    <div className={cn(
      'rounded-r-xl border-l-4 bg-card border border-l-[6px] border-border shadow-sm',
      'transition-all duration-200 hover:shadow-md',
      cfg.border,
    )}>
      <div className="px-4 py-4">
        {/* Header row */}
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="flex items-start gap-2 min-w-0">
            <div className={cn('mt-0.5 h-2 w-2 rounded-full shrink-0', cfg.dot)} />
            <h3 className="text-sm font-semibold text-foreground leading-snug">
              {notice.title}
            </h3>
          </div>
          <span className={cn(
            'shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold',
            cfg.badge,
          )}>
            {cfg.label}
          </span>
        </div>

        {/* Body */}
        <p className="text-sm text-muted-foreground leading-relaxed pl-4">
          {body}
        </p>

        {/* Expand / collapse */}
        {long && (
          <button
            onClick={() => setExpanded(e => !e)}
            className="mt-2 ml-4 flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            {expanded ? (
              <><ChevronUp className="h-3 w-3" /> কম দেখুন</>
            ) : (
              <><ChevronDown className="h-3 w-3" /> আরও দেখুন</>
            )}
          </button>
        )}

        {/* Footer */}
        <div className="mt-3 pl-4 flex items-center gap-3 flex-wrap text-[11px] text-muted-foreground">
          {notice.publishedAt && (
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {formatDate(notice.publishedAt)}
            </span>
          )}
          {expiringSoon && notice.expiresAt && (
            <span className="text-amber-600 font-medium">
              মেয়াদ শেষ {formatDate(notice.expiresAt)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

interface Props {
  notices:  MemberNotice[];
  loading?: boolean;
}

export function NoticeBoard({ notices, loading }: Props) {
  const urgentCount = notices.filter(n => n.priority === 'URGENT').length;

  return (
    <div className="rounded-xl border bg-card shadow-sm flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b px-5 py-4">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-muted-foreground" />
          <p className="text-sm font-semibold text-foreground">নোটিশ বোর্ড</p>
        </div>
        <div className="flex items-center gap-2">
          {urgentCount > 0 && (
            <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
              {toBengaliDigits(urgentCount)}টি জরুরি
            </span>
          )}
          {!loading && notices.length > 0 && (
            <span className="text-xs text-muted-foreground">
              {toBengaliDigits(notices.length)}টি সক্রিয়
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 p-5">
        {loading ? (
          <Skeleton />
        ) : notices.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <Megaphone className="h-8 w-8 text-muted-foreground/30 mb-3" />
            <p className="text-sm font-medium text-foreground">কোনো নোটিশ নেই</p>
            <p className="mt-1 text-xs text-muted-foreground">
              ফাউন্ডেশনের ঘোষণা এখানে দেখা যাবে।
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {notices.map(notice => (
              <NoticeCard key={notice.id} notice={notice} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
