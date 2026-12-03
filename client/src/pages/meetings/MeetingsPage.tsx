import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, Plus, MapPin, Clock, CheckCircle2, XCircle, Calendar } from 'lucide-react';
import { apiClient } from '@/api/client';
import { cn, formatDate, toBengaliDigits } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';

interface Meeting {
  id: string;
  title: string;
  agenda?: string;
  location?: string;
  scheduledAt: string;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
  minutes?: string;
  createdBy?: { email: string };
  createdAt: string;
}

const STATUS_CONFIG = {
  SCHEDULED:  { cls: 'bg-blue-100 text-blue-700',    icon: Clock,        label: 'নির্ধারিত'  },
  COMPLETED:  { cls: 'bg-emerald-100 text-emerald-700', icon: CheckCircle2, label: 'সম্পন্ন'  },
  CANCELLED:  { cls: 'bg-red-100 text-red-700',      icon: XCircle,      label: 'বাতিল'  },
};

// ── Add Meeting Modal ─────────────────────────────────────────────────────────
function AddMeetingModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [form, setForm] = useState({
    title: '', agenda: '', location: '',
    scheduledAt: '',
  });
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiClient.post('/meetings', {
        ...form,
        agenda:   form.agenda   || undefined,
        location: form.location || undefined,
      });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      setError(msg ?? 'সভা তৈরি ব্যর্থ হয়েছে');
    } finally { setLoading(false); }
  };

  const inputCls = "w-full h-9 rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-card shadow-xl animate-fade-in">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">সভা নির্ধারণ</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xl">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">শিরোনাম *</label>
            <input className={inputCls} placeholder="যেমন মাসিক সাধারণ সভা" required
              value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">তারিখ ও সময় *</label>
              <input type="datetime-local" className={inputCls} required
                value={form.scheduledAt} onChange={e => setForm(f => ({ ...f, scheduledAt: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">স্থান</label>
              <input className={inputCls} placeholder="যেমন ফাউন্ডেশন হল"
                value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">আলোচ্যসূচি</label>
            <textarea rows={4}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
              placeholder="সভার আলোচ্যসূচি ও আলোচনার বিষয়…"
              value={form.agenda} onChange={e => setForm(f => ({ ...f, agenda: e.target.value }))} />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 rounded-lg border py-2 text-sm font-medium hover:bg-muted">বাতিল</button>
            <button type="submit" disabled={loading}
              className="flex-1 rounded-lg bg-primary text-primary-foreground py-2 text-sm font-semibold hover:bg-primary/90 disabled:opacity-60">
              {loading ? 'নির্ধারণ হচ্ছে…' : 'সভা নির্ধারণ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Meeting Card ──────────────────────────────────────────────────────────────
function MeetingCard({ meeting, isAdmin, onStatusChange }: {
  meeting: Meeting;
  isAdmin: boolean;
  onStatusChange: (id: string, status: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const cfg  = STATUS_CONFIG[meeting.status];
  const Icon = cfg.icon;
  const isPast = new Date(meeting.scheduledAt) < new Date();

  return (
    <div className="rounded-xl border bg-card shadow-sm hover:shadow-md transition-all">
      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
              meeting.status === 'SCHEDULED' ? 'bg-blue-100' :
              meeting.status === 'COMPLETED' ? 'bg-emerald-100' : 'bg-red-100')}>
              <CalendarDays className={cn('h-5 w-5',
                meeting.status === 'SCHEDULED' ? 'text-blue-700' :
                meeting.status === 'COMPLETED' ? 'text-emerald-700' : 'text-red-700')} />
            </div>
            <div className="min-w-0">
              <h3 className="font-semibold text-foreground">{meeting.title}</h3>
              <div className="flex flex-wrap gap-3 mt-1 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {toBengaliDigits(new Date(meeting.scheduledAt).toLocaleString('bn-BD', {
                    year: 'numeric', month: 'short', day: 'numeric',
                    hour: '2-digit', minute: '2-digit',
                  }))}
                </span>
                {meeting.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />{meeting.location}
                  </span>
                )}
              </div>
            </div>
          </div>
          <span className={cn('shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold', cfg.cls)}>
            <Icon className="h-3 w-3" />{cfg.label}
          </span>
        </div>

        {/* Agenda */}
        {meeting.agenda && (
          <div className="mt-3 pl-13">
            <p className={cn('text-sm text-muted-foreground leading-relaxed',
              !expanded && meeting.agenda.length > 120 && 'line-clamp-2')}>
              {meeting.agenda}
            </p>
            {meeting.agenda.length > 120 && (
              <button onClick={() => setExpanded(e => !e)}
                className="mt-1 text-xs font-medium text-primary hover:underline">
                {expanded ? 'কম দেখুন' : 'আরও দেখুন'}
              </button>
            )}
          </div>
        )}

        {/* Minutes */}
        {meeting.minutes && (
          <div className="mt-3 rounded-lg bg-muted/40 px-3 py-2">
            <p className="text-xs font-semibold text-muted-foreground mb-1">সভার কার্যবিবরণী</p>
            <p className="text-sm text-foreground">{meeting.minutes}</p>
          </div>
        )}

        {/* Admin actions */}
        {isAdmin && meeting.status === 'SCHEDULED' && (
          <div className="mt-4 flex gap-2 flex-wrap">
            <button
              onClick={() => onStatusChange(meeting.id, 'COMPLETED')}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-100 text-emerald-700 px-3 py-1.5 text-xs font-semibold hover:bg-emerald-200 transition-colors"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />সম্পন্ন চিহ্নিত
            </button>
            <button
              onClick={() => onStatusChange(meeting.id, 'CANCELLED')}
              className="flex items-center gap-1.5 rounded-lg bg-red-100 text-red-700 px-3 py-1.5 text-xs font-semibold hover:bg-red-200 transition-colors"
            >
              <XCircle className="h-3.5 w-3.5" />বাতিল
            </button>
          </div>
        )}

        {/* Created info */}
        <div className="mt-3 pt-3 border-t flex items-center justify-between text-xs text-muted-foreground">
          <span>নির্ধারিত {formatDate(meeting.createdAt)}</span>
          {isPast && meeting.status === 'SCHEDULED' && (
            <span className="text-amber-600 font-medium">সময় পেরিয়ে গেছে</span>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export function MeetingsPage() {
  const { user } = useAuthStore();
  const isAdmin  = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';

  const [status,  setStatus]  = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['meetings', status],
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (status) params.status = status;
      const { data } = await apiClient.get('/meetings', { params });
      return data;
    },
    staleTime: 1000 * 60,
  });

  const meetings: Meeting[] = data?.data ?? [];
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['meetings'] });

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      await apiClient.patch(`/meetings/${id}`, { status: newStatus });
      refresh();
    } catch { alert('সভা আপডেট ব্যর্থ হয়েছে'); }
  };

  const upcoming  = meetings.filter(m => m.status === 'SCHEDULED' && new Date(m.scheduledAt) >= new Date());
  const past      = meetings.filter(m => m.status !== 'SCHEDULED' || new Date(m.scheduledAt) < new Date());

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">সভা</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">ফাউন্ডেশনের সভা ও অনুষ্ঠান</p>
        </div>
        {isAdmin && (
          <button onClick={() => setShowAdd(true)}
            className="flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-2.5 text-sm font-semibold hover:bg-primary/90 shadow-sm">
            <Plus className="h-4 w-4" />সভা নির্ধারণ
          </button>
        )}
      </div>

      {/* Filter */}
      <div className="flex gap-3">
        <select value={status} onChange={e => setStatus(e.target.value)}
          className="h-9 rounded-xl border bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
          <option value="">সব সভা</option>
          <option value="SCHEDULED">নির্ধারিত</option>
          <option value="COMPLETED">সম্পন্ন</option>
          <option value="CANCELLED">বাতিল</option>
        </select>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({length:4}).map((_,i) => (
            <div key={i} className="h-36 rounded-xl border bg-muted animate-pulse" />
          ))}
        </div>
      ) : meetings.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Calendar className="h-12 w-12 text-muted-foreground/30 mb-4" />
          <p className="font-semibold">এখনো কোনো সভা নেই</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {isAdmin ? 'প্রথম সভা নির্ধারণ করুন' : 'এই মুহূর্তে কোনো সভা নির্ধারিত নেই'}
          </p>
          {isAdmin && (
            <button onClick={() => setShowAdd(true)}
              className="mt-4 rounded-xl bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold hover:bg-primary/90">
              সভা নির্ধারণ
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Upcoming */}
          {upcoming.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                আসন্ন ({toBengaliDigits(upcoming.length)})
              </h2>
              {upcoming.map(m => (
                <MeetingCard key={m.id} meeting={m} isAdmin={isAdmin} onStatusChange={handleStatusChange} />
              ))}
            </div>
          )}

          {/* Past */}
          {past.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                অতীত ({toBengaliDigits(past.length)})
              </h2>
              {past.map(m => (
                <MeetingCard key={m.id} meeting={m} isAdmin={isAdmin} onStatusChange={handleStatusChange} />
              ))}
            </div>
          )}
        </div>
      )}

      {showAdd && <AddMeetingModal onClose={() => setShowAdd(false)} onSuccess={refresh} />}
    </div>
  );
}
