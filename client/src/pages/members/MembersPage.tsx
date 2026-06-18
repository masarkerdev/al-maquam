import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Plus, Eye, Phone, Mail, Calendar, Users, UserCheck, Clock } from 'lucide-react';
import { apiClient } from '@/api/client';
import { cn, formatDate, formatCurrency, getInitials } from '@/lib/utils';

// ── Types ─────────────────────────────────────────────────────────────────────
interface Member {
  id: string;
  membershipNo: string;
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
  joinDate: string;
  monthlyContributionAmount: number;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  photoUrl?: string;
  createdAt: string;
}

// ── Status badge ──────────────────────────────────────────────────────────────
const STATUS_CLS = {
  ACTIVE:    'bg-emerald-100 text-emerald-700',
  INACTIVE:  'bg-slate-100 text-slate-600',
  SUSPENDED: 'bg-red-100 text-red-600',
};

// ── Add Member Modal ──────────────────────────────────────────────────────────
function AddMemberModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [form, setForm] = useState({
    membershipNo: '',
    fullName: '',
    phone: '',
    email: '',
    address: '',
    joinDate: new Date().toISOString().split('T')[0],
    monthlyContributionAmount: 5000,
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiClient.post('/members', form);
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      setError(msg ?? 'Failed to add member');
    } finally {
      setLoading(false);
    }
  };

  const inputCls = "w-full h-9 rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-card shadow-xl animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">Add New Member</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xl">✕</button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Membership No *</label>
              <input className={inputCls} placeholder="AMF-0001" required
                value={form.membershipNo} onChange={e => setForm(f => ({ ...f, membershipNo: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Join Date *</label>
              <input className={inputCls} type="date" required
                value={form.joinDate} onChange={e => setForm(f => ({ ...f, joinDate: e.target.value }))} />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Full Name *</label>
            <input className={inputCls} placeholder="Abdullah Rahman" required
              value={form.fullName} onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Phone *</label>
              <input className={inputCls} placeholder="01XXXXXXXXX" required
                value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Monthly Rate (BDT)</label>
              <input className={inputCls} type="number" min="0"
                value={form.monthlyContributionAmount}
                onChange={e => setForm(f => ({ ...f, monthlyContributionAmount: Number(e.target.value) }))} />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Email</label>
            <input className={inputCls} type="email" placeholder="member@example.com"
              value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Address</label>
            <input className={inputCls} placeholder="Chittagong, Bangladesh"
              value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 rounded-lg border py-2 text-sm font-medium hover:bg-muted transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 rounded-lg bg-primary text-primary-foreground py-2 text-sm font-semibold hover:bg-primary/90 disabled:opacity-60 transition-colors">
              {loading ? 'Adding…' : 'Add Member'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Member Card ───────────────────────────────────────────────────────────────
function MemberCard({ member, onClick, onApprove }: { member: Member; onClick: () => void; onApprove?: (id: string) => void }) {
  return (
    <div
      onClick={onClick}
      className="rounded-xl border bg-card p-5 shadow-sm hover:shadow-md transition-all cursor-pointer hover:border-primary/30"
    >
      <div className="flex items-start gap-4">
        {/* Avatar */}
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-semibold text-sm">
          {member.photoUrl
            ? <img src={member.photoUrl} alt={member.fullName} className="h-12 w-12 rounded-full object-cover" />
            : getInitials(member.fullName)
          }
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="font-semibold text-foreground truncate">{member.fullName}</p>
            <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold', STATUS_CLS[member.status])}>
              {member.status}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5 font-mono">{member.membershipNo}</p>

          <div className="mt-3 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Phone className="h-3 w-3" />{member.phone}
            </div>
            {member.email && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Mail className="h-3 w-3" />{member.email}
              </div>
            )}
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Calendar className="h-3 w-3" />Joined {formatDate(member.joinDate)}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t pt-3">
        <span className="text-xs text-muted-foreground">Monthly rate</span>
        <span className="text-sm font-semibold text-primary">
          {formatCurrency(member.monthlyContributionAmount)}
        </span>
      </div>
      {member.status === 'INACTIVE' && onApprove && (
        <button onClick={e => { e.stopPropagation(); onApprove(member.id); }}
          className="mt-2 w-full flex items-center justify-center gap-1.5 rounded-lg bg-emerald-100 text-emerald-700 px-3 py-1.5 text-xs font-semibold hover:bg-emerald-200 transition-colors">
          <UserCheck className="h-3.5 w-3.5" />Approve Member
        </button>
      )}
    </div>
  );
}


// ── Edit Member Modal ─────────────────────────────────────────────────────────
function EditMemberModal({ member, onClose, onSuccess }: {
  member: Member;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [form, setForm] = useState({
    fullName:                  member.fullName,
    phone:                     member.phone,
    email:                     member.email ?? '',
    address:                   member.address ?? '',
    monthlyContributionAmount: member.monthlyContributionAmount,
    joinDate:                  member.joinDate.split('T')[0],
    status:                    member.status,
  });
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiClient.patch(`/members/${member.id}`, {
        ...form,
        email:   form.email   || undefined,
        address: form.address || undefined,
      });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      setError(msg ?? 'Failed to update member');
    } finally { setLoading(false); }
  };

  const inputCls = "w-full h-9 rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-card shadow-xl animate-fade-in max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b px-6 py-4 sticky top-0 bg-card">
          <h2 className="text-lg font-semibold">Edit Member</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xl">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Full Name *</label>
            <input className={inputCls} required value={form.fullName}
              onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Phone *</label>
              <input className={inputCls} required value={form.phone}
                onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Join Date</label>
              <input type="date" className={inputCls} value={form.joinDate}
                onChange={e => setForm(f => ({ ...f, joinDate: e.target.value }))} />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Email</label>
            <input type="email" className={inputCls} value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Address</label>
            <input className={inputCls} value={form.address}
              onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Monthly Rate (BDT)</label>
              <input type="number" min="0" className={inputCls}
                value={form.monthlyContributionAmount}
                onChange={e => setForm(f => ({ ...f, monthlyContributionAmount: Number(e.target.value) }))} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Status</label>
              <select className={inputCls} value={form.status}
                onChange={e => setForm(f => ({ ...f, status: e.target.value as Member['status'] }))}>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
                <option value="SUSPENDED">Suspended</option>
              </select>
            </div>
          </div>

          {/* Photo Upload */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Photo</label>
            <input type="file" accept="image/*"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const fd = new FormData();
                fd.append('photo', file);
                try {
                  await apiClient.post(`/members/${member.id}/photo`, fd, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                  });
                  onSuccess();
                } catch { alert('Photo upload failed'); }
              }}
              className="w-full text-sm text-muted-foreground file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 cursor-pointer"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 rounded-lg border py-2 text-sm font-medium hover:bg-muted">Cancel</button>
            <button type="submit" disabled={loading}
              className="flex-1 rounded-lg bg-primary text-primary-foreground py-2 text-sm font-semibold hover:bg-primary/90 disabled:opacity-60">
              {loading ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export function MembersPage() {
  const [search, setSearch]     = useState('');
  const [status, setStatus]     = useState('');
  const [page, setPage]         = useState(1);
  const [showAdd, setShowAdd]   = useState(false);
  const [selected,  setSelected]  = useState<Member | null>(null);
  const [editMember, setEditMember] = useState<Member | null>(null);
  const [tab,       setTab]       = useState<'all' | 'pending'>('all');
  const queryClient = useQueryClient();

  // Fetch pending count for badge
  const { data: pendingData } = useQuery({
    queryKey: ['members-pending-count'],
    queryFn: async () => {
      const { data } = await apiClient.get('/members', { params: { status: 'INACTIVE', limit: '1' } });
      return data?.meta?.total ?? 0;
    },
    staleTime: 1000 * 30,
  });
  const pendingCount = pendingData ?? 0;

  const { data, isLoading } = useQuery({
    queryKey: ['members', search, status, page, tab],
    queryFn: async () => {
      const params: Record<string, string> = { page: String(page), limit: '12' };
      if (search) params.q = search;
      if (tab === 'pending') {
        params.status = 'INACTIVE';
      } else {
        params.status = status || 'ACTIVE';
      }
      const { data } = await apiClient.get('/members', { params });
      return data;
    },
    staleTime: 1000 * 60,
  });

  const members: Member[] = data?.data ?? [];
  const meta = data?.meta;

  const handleApprove = async (id: string) => {
    try {
      await apiClient.post(`/members/${id}/approve`);
      queryClient.invalidateQueries({ queryKey: ['members'] });
    } catch (err: unknown) {
      alert((err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message ?? 'Failed');
    }
  };

  const handleDeactivate = async (id: string, name: string) => {
    if (!confirm(`"${name}" কে Inactive করবেন? পরে আবার Activate করা যাবে।`)) return;
    try {
      await apiClient.patch(`/members/${id}`, { status: 'INACTIVE' });
      queryClient.invalidateQueries({ queryKey: ['members'] });
    } catch (err: unknown) {
      alert((err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message ?? 'Failed');
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`"${name}" কে সম্পূর্ণ DELETE করবেন?\n\nতার সব contribution ও payment history মুছে যাবে।\nTotal collection ও balance থেকে বাদ যাবে।\n\nএই কাজ undo করা যাবে না!`)) return;
    if (!confirm(`শেষবার নিশ্চিত করুন: "${name}" এর সব data মুছে দেবেন?`)) return;
    try {
      await apiClient.delete(`/members/${id}?hard=true`);
      queryClient.invalidateQueries({ queryKey: ['members'] });
    } catch (err: unknown) {
      alert((err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message ?? 'Failed');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Members</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {meta ? `${meta.total} total members` : 'Loading…'}
          </p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-2.5 text-sm font-semibold hover:bg-primary/90 transition-colors shadow-sm"
        >
          <Plus className="h-4 w-4" />
          Add Member
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b">
        {[
          { id: 'all',     label: 'All Members' },
          { id: 'pending', label: 'Pending Approval' },
        ].map(t => (
          <button key={t.id} onClick={() => { setTab(t.id as 'all' | 'pending'); setPage(1); }}
            className={cn('pb-2 px-1 text-sm font-medium border-b-2 transition-colors -mb-px',
              tab === t.id
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground')}>
            {t.label}
            {t.id === 'pending' && pendingCount > 0 && (
              <span className="ml-2 rounded-full bg-red-500 text-white px-1.5 py-0.5 text-[10px] font-bold">
                {pendingCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search by name, membership no, phone…"
            className="h-10 w-full rounded-xl border bg-card pl-9 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <select
          value={status}
          onChange={e => { setStatus(e.target.value); setPage(1); }}
          className="h-10 rounded-xl border bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">All Status</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
          <option value="SUSPENDED">Suspended</option>
        </select>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-48 rounded-xl border bg-muted animate-pulse" />
          ))}
        </div>
      ) : members.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Users className="h-12 w-12 text-muted-foreground/30 mb-4" />
          <p className="font-semibold text-foreground">No members found</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {search ? 'Try a different search term' : 'Add your first member to get started'}
          </p>
          {!search && (
            <button onClick={() => setShowAdd(true)}
              className="mt-4 rounded-xl bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold hover:bg-primary/90">
              Add Member
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {members.map(m => (
              <MemberCard key={m.id} member={m} onClick={() => setSelected(m)} onApprove={tab === 'pending' ? handleApprove : undefined} />
            ))}
          </div>

          {/* Pagination */}
          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button disabled={page === 1} onClick={() => setPage(p => p - 1)}
                className="rounded-lg border px-3 py-1.5 text-sm disabled:opacity-40 hover:bg-muted">
                ← Prev
              </button>
              <span className="text-sm text-muted-foreground">
                Page {meta.page} of {meta.totalPages}
              </span>
              <button disabled={page === meta.totalPages} onClick={() => setPage(p => p + 1)}
                className="rounded-lg border px-3 py-1.5 text-sm disabled:opacity-40 hover:bg-muted">
                Next →
              </button>
            </div>
          )}
        </>
      )}

      {/* Add Modal */}
      {editMember && <EditMemberModal member={editMember} onClose={() => setEditMember(null)} onSuccess={() => queryClient.invalidateQueries({ queryKey: ['members'] })} />
      }
      {showAdd && (
        <AddMemberModal
          onClose={() => setShowAdd(false)}
          onSuccess={() => queryClient.invalidateQueries({ queryKey: ['members'] })}
        />
      )}

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-card shadow-xl animate-fade-in">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="text-lg font-semibold">Member Profile</h2>
              <button onClick={() => setSelected(null)} className="text-muted-foreground hover:text-foreground text-xl">✕</button>
            </div>
            <div className="p-6 space-y-4">
              {/* Avatar + name */}
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground text-xl font-bold">
                  {getInitials(selected.fullName)}
                </div>
                <div>
                  <p className="text-lg font-bold">{selected.fullName}</p>
                  <p className="text-sm font-mono text-muted-foreground">{selected.membershipNo}</p>
                  <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold', STATUS_CLS[selected.status])}>
                    {selected.status}
                  </span>
                </div>
              </div>

              {/* Details */}
              <div className="space-y-3 rounded-xl bg-muted/30 p-4">
                {[
                  { label: 'Phone',        value: selected.phone },
                  { label: 'Email',        value: selected.email || '—' },
                  { label: 'Address',      value: selected.address || '—' },
                  { label: 'Join Date',    value: formatDate(selected.joinDate) },
                  { label: 'Monthly Rate', value: formatCurrency(selected.monthlyContributionAmount) },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{label}</span>
                    <span className="font-medium">{value}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <button onClick={() => { setEditMember(selected); setSelected(null); }}
                  className="w-full rounded-xl bg-primary text-primary-foreground py-2.5 text-sm font-semibold hover:bg-primary/90 transition-colors">
                  ✏️ Edit Member
                </button>
                <button onClick={() => setSelected(null)}
                  className="w-full rounded-xl border py-2.5 text-sm font-medium hover:bg-muted transition-colors">
                  Close
                </button>
                {selected.status === 'ACTIVE' && (
                  <button onClick={() => { setSelected(null); handleDeactivate(selected.id, selected.fullName); }}
                    className="w-full rounded-xl border border-amber-300 bg-amber-50 text-amber-700 py-2.5 text-sm font-medium hover:bg-amber-100 transition-colors">
                    ⏸ Deactivate Member
                  </button>
                )}
                {selected.status === 'INACTIVE' && (
                  <button onClick={() => { setSelected(null); handleApprove(selected.id); }}
                    className="w-full rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-700 py-2.5 text-sm font-medium hover:bg-emerald-100 transition-colors">
                    ✓ Activate Member
                  </button>
                )}
                <button onClick={() => { handleDelete(selected.id, selected.fullName); setSelected(null); }}
                  className="w-full rounded-xl border border-red-300 bg-red-50 text-red-700 py-2.5 text-sm font-medium hover:bg-red-100 transition-colors">
                  🗑 Delete Member
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
