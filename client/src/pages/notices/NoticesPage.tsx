import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Plus, Eye, EyeOff, Trash2, Megaphone } from 'lucide-react';
import { apiClient } from '@/api/client';
import { cn, formatDate } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';

interface Notice {
  id: string;
  title: string;
  body: string;
  audience: 'ALL' | 'MEMBERS' | 'ADMINS';
  priority: 'NORMAL' | 'IMPORTANT' | 'URGENT';
  isPublished: boolean;
  publishedAt?: string;
  expiresAt?: string;
  createdBy?: { email: string };
  createdAt: string;
}

const PRIORITY_CONFIG = {
  URGENT:    { cls: 'bg-red-100 text-red-700',    border: 'border-l-red-500',    label: 'জরুরি'    },
  IMPORTANT: { cls: 'bg-amber-100 text-amber-700', border: 'border-l-amber-400',  label: 'গুরুত্বপূর্ণ' },
  NORMAL:    { cls: 'bg-slate-100 text-slate-600', border: 'border-l-slate-300',  label: 'নোটিশ'    },
};

const AUDIENCE_LABELS: Record<string,string> = {
  ALL: 'সবাই', MEMBERS: 'সদস্য', ADMINS: 'অ্যাডমিন',
};

// ── Add Notice Modal ──────────────────────────────────────────────────────────
function AddNoticeModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [form, setForm] = useState({
    title: '', body: '',
    audience: 'ALL', priority: 'NORMAL',
    isPublished: true, expiresAt: '',
  });
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiClient.post('/notices', {
        ...form,
        expiresAt: form.expiresAt || undefined,
      });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      setError(msg ?? 'নোটিশ তৈরি ব্যর্থ হয়েছে');
    } finally { setLoading(false); }
  };

  const inputCls = "w-full h-9 rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-card shadow-xl animate-fade-in">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">নোটিশ তৈরি</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xl">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">শিরোনাম *</label>
            <input className={inputCls} placeholder="নোটিশের শিরোনাম" required
              value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">বিবরণ *</label>
            <textarea required rows={4}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
              placeholder="নোটিশের বিষয়বস্তু…"
              value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">কাদের জন্য</label>
              <select className={inputCls} value={form.audience}
                onChange={e => setForm(f => ({ ...f, audience: e.target.value }))}>
                <option value="ALL">সবাই</option>
                <option value="MEMBERS">শুধু সদস্য</option>
                <option value="ADMINS">শুধু অ্যাডমিন</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">গুরুত্ব</label>
              <select className={inputCls} value={form.priority}
                onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                <option value="NORMAL">সাধারণ</option>
                <option value="IMPORTANT">গুরুত্বপূর্ণ</option>
                <option value="URGENT">জরুরি</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">মেয়াদ শেষের তারিখ (ঐচ্ছিক)</label>
            <input type="date" className={inputCls}
              value={form.expiresAt} onChange={e => setForm(f => ({ ...f, expiresAt: e.target.value }))} />
          </div>

          <div className="flex items-center gap-2">
            <input type="checkbox" id="publish" checked={form.isPublished}
              onChange={e => setForm(f => ({ ...f, isPublished: e.target.checked }))} />
            <label htmlFor="publish" className="text-sm text-muted-foreground">এখনই প্রকাশ করুন</label>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 rounded-lg border py-2 text-sm font-medium hover:bg-muted">বাতিল</button>
            <button type="submit" disabled={loading}
              className="flex-1 rounded-lg bg-primary text-primary-foreground py-2 text-sm font-semibold hover:bg-primary/90 disabled:opacity-60">
              {loading ? 'তৈরি হচ্ছে…' : 'নোটিশ তৈরি'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Notice Card ───────────────────────────────────────────────────────────────
function NoticeCard({ notice, isAdmin, onToggle, onDelete }: {
  notice: Notice;
  isAdmin: boolean;
  onToggle: (id: string, published: boolean) => void;
  onDelete: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const cfg = PRIORITY_CONFIG[notice.priority];

  return (
    <div className={cn(
      'rounded-xl border bg-card shadow-sm border-l-4 transition-all hover:shadow-md',
      cfg.border,
    )}>
      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-start gap-2 min-w-0">
            <div className={cn('mt-0.5 h-2 w-2 rounded-full shrink-0',
              notice.priority === 'URGENT' ? 'bg-red-500' :
              notice.priority === 'IMPORTANT' ? 'bg-amber-400' : 'bg-slate-400')} />
            <h3 className="font-semibold text-foreground leading-snug">{notice.title}</h3>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
            <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold border', cfg.cls)}>
              {cfg.label}
            </span>
            <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold',
              notice.isPublished ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500')}>
              {notice.isPublished ? 'প্রকাশিত' : 'খসড়া'}
            </span>
          </div>
        </div>

        {/* Body */}
        <p className={cn('text-sm text-muted-foreground leading-relaxed pl-4',
          !expanded && notice.body.length > 150 && 'line-clamp-2')}>
          {notice.body}
        </p>
        {notice.body.length > 150 && (
          <button onClick={() => setExpanded(e => !e)}
            className="mt-1 ml-4 text-xs font-medium text-primary hover:underline">
            {expanded ? 'কম দেখুন' : 'আরও দেখুন'}
          </button>
        )}

        {/* Footer */}
        <div className="mt-3 pl-4 flex items-center justify-between flex-wrap gap-2">
          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
            {notice.publishedAt && <span>প্রকাশিত {formatDate(notice.publishedAt)}</span>}
            {notice.expiresAt && (
              <span className="text-amber-600">মেয়াদ শেষ {formatDate(notice.expiresAt)}</span>
            )}
            <span>কাদের জন্য: {AUDIENCE_LABELS[notice.audience] ?? notice.audience}</span>
          </div>

          {/* Admin actions */}
          {isAdmin && (
            <div className="flex gap-1">
              <button
                onClick={() => onToggle(notice.id, !notice.isPublished)}
                className={cn('flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors',
                  notice.isPublished
                    ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200')}
              >
                {notice.isPublished ? <><EyeOff className="h-3 w-3" />অপ্রকাশ</> : <><Eye className="h-3 w-3" />প্রকাশ</>}
              </button>
              <button
                onClick={() => onDelete(notice.id)}
                className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium bg-red-100 text-red-700 hover:bg-red-200 transition-colors"
              >
                <Trash2 className="h-3 w-3" />মুছুন
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export function NoticesPage() {
  const { user } = useAuthStore();
  const isAdmin  = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';

  const [showAdd,   setShowAdd]   = useState(false);
  const [audience,  setAudience]  = useState('');
  const [priority,  setPriority]  = useState('');
  const [published, setPublished] = useState('');
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['notices', audience, priority, published],
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (audience)  params.audience    = audience;
      if (priority)  params.priority    = priority;
      if (published) params.isPublished = published;
      const { data } = await apiClient.get('/notices', { params });
      return data;
    },
    staleTime: 1000 * 60,
  });

  const notices: Notice[] = data?.data ?? [];
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['notices'] });

  const handleToggle = async (id: string, publish: boolean) => {
    try {
      await apiClient.patch(`/notices/${id}`, { isPublished: publish });
      refresh();
    } catch { alert('নোটিশ আপডেট ব্যর্থ হয়েছে'); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('এই নোটিশটি মুছবেন?')) return;
    try {
      await apiClient.delete(`/notices/${id}`);
      refresh();
    } catch { alert('নোটিশ মুছতে ব্যর্থ হয়েছে'); }
  };

  const selectCls = "h-9 rounded-xl border bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">নোটিশ</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">ফাউন্ডেশনের ঘোষণা ও আপডেট</p>
        </div>
        {isAdmin && (
          <button onClick={() => setShowAdd(true)}
            className="flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-2.5 text-sm font-semibold hover:bg-primary/90 shadow-sm">
            <Plus className="h-4 w-4" />নোটিশ তৈরি
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select className={selectCls} value={audience} onChange={e => setAudience(e.target.value)}>
          <option value="">সব শ্রোতা</option>
          <option value="ALL">সবাই</option>
          <option value="MEMBERS">সদস্য</option>
          <option value="ADMINS">অ্যাডমিন</option>
        </select>
        <select className={selectCls} value={priority} onChange={e => setPriority(e.target.value)}>
          <option value="">সব গুরুত্ব</option>
          <option value="URGENT">জরুরি</option>
          <option value="IMPORTANT">গুরুত্বপূর্ণ</option>
          <option value="NORMAL">সাধারণ</option>
        </select>
        {isAdmin && (
          <select className={selectCls} value={published} onChange={e => setPublished(e.target.value)}>
            <option value="">সব অবস্থা</option>
            <option value="true">প্রকাশিত</option>
            <option value="false">খসড়া</option>
          </select>
        )}
      </div>

      {/* Notices */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({length:4}).map((_,i) => (
            <div key={i} className="h-32 rounded-xl border bg-muted animate-pulse" />
          ))}
        </div>
      ) : notices.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Megaphone className="h-12 w-12 text-muted-foreground/30 mb-4" />
          <p className="font-semibold">এখনো কোনো নোটিশ নেই</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {isAdmin ? 'সদস্যদের জন্য প্রথম নোটিশ তৈরি করুন' : 'এই মুহূর্তে কোনো ঘোষণা নেই'}
          </p>
          {isAdmin && (
            <button onClick={() => setShowAdd(true)}
              className="mt-4 rounded-xl bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold hover:bg-primary/90">
              নোটিশ তৈরি
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {notices.map(n => (
            <NoticeCard
              key={n.id}
              notice={n}
              isAdmin={isAdmin}
              onToggle={handleToggle}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {showAdd && <AddNoticeModal onClose={() => setShowAdd(false)} onSuccess={refresh} />}
    </div>
  );
}
