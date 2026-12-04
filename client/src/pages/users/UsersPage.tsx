import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck, Plus, UserX, UserCheck, KeyRound, Trash2, Eye, EyeOff } from 'lucide-react';
import { apiClient } from '@/api/client';
import { useAuthStore } from '@/store/auth.store';
import { cn, formatDate, getInitials } from '@/lib/utils';

interface User {
  id: string;
  email: string;
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
  role: { name: string };
  memberProfile?: {
    id: string;
    membershipNo: string;
    fullName: string;
  };
}

interface Member {
  id: string;
  membershipNo: string;
  fullName: string;
}

const ROLE_CONFIG: Record<string, { cls: string; label: string }> = {
  SUPER_ADMIN: { cls: 'bg-red-100 text-red-700',     label: 'Super Admin' },
  ADMIN:       { cls: 'bg-blue-100 text-blue-700',   label: 'Admin'       },
  ACCOUNTANT:  { cls: 'bg-green-100 text-green-700', label: 'Accountant'  },
  MEMBER:      { cls: 'bg-slate-100 text-slate-600', label: 'Member'      },
};

// ── Add User Modal ────────────────────────────────────────────────────────────
function AddUserModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [form, setForm] = useState({
    email: '', password: '', role: 'MEMBER', memberId: '',
  });
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  // Fetch members for linking
  const { data: membersData } = useQuery({
    queryKey: ['members-all'],
    queryFn: async () => {
      const { data } = await apiClient.get('/members', { params: { limit: '100' } });
      return data.data as Member[];
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiClient.post('/users', {
        email:    form.email,
        password: form.password,
        role:     form.role,
        memberProfileId: form.memberId || undefined,
      });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      setError(msg ?? 'Failed to create user');
    } finally { setLoading(false); }
  };

  const inputCls = "w-full h-9 rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-card shadow-xl animate-fade-in">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">Add User Account</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xl">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Email *</label>
            <input type="email" className={inputCls} placeholder="user@almaqam.org" required
              value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Password *</label>
            <input type="password" className={inputCls} placeholder="Min. 8 characters" required minLength={8}
              value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Role *</label>
            <select className={inputCls} value={form.role}
              onChange={e => setForm(f => ({ ...f, role: e.target.value, memberId: '' }))}>
              <option value="MEMBER">Member</option>
              <option value="ACCOUNTANT">Accountant</option>
              <option value="ADMIN">Admin</option>
              <option value="SUPER_ADMIN">Super Admin</option>
            </select>
          </div>

          {/* Link to member profile (only for MEMBER role) */}
          {form.role === 'MEMBER' && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Link to Member Profile
              </label>
              <select className={inputCls} value={form.memberId}
                onChange={e => setForm(f => ({ ...f, memberId: e.target.value }))}>
                <option value="">— Select a member —</option>
                {(membersData ?? []).map(m => (
                  <option key={m.id} value={m.id}>
                    {m.membershipNo} — {m.fullName}
                  </option>
                ))}
              </select>
              <p className="text-xs text-muted-foreground">
                Linking allows this user to see their own contribution history.
              </p>
            </div>
          )}

          <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-800">
            Share the email and password with the user. Ask them to change it on first login.
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 rounded-lg border py-2 text-sm font-medium hover:bg-muted">Cancel</button>
            <button type="submit" disabled={loading}
              className="flex-1 rounded-lg bg-primary text-primary-foreground py-2 text-sm font-semibold hover:bg-primary/90 disabled:opacity-60">
              {loading ? 'Creating…' : 'Create User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Reset Password Modal ──────────────────────────────────────────────────────
function ResetPasswordModal({ user, onClose, onSuccess }: {
  user: User; onClose: () => void; onSuccess: () => void;
}) {
  const [password, setPassword] = useState('');
  const [show,     setShow]     = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');

  const handleReset = async () => {
    if (password.length < 8) { setError('Password must be at least 8 characters'); return; }
    setError('');
    setLoading(true);
    try {
      await apiClient.patch(`/users/${user.id}/password`, { newPassword: password });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      setError(msg ?? 'Failed to reset password');
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-card shadow-xl animate-fade-in">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">Reset Password</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xl">✕</button>
        </div>
        <div className="p-6 space-y-4">
          <p className="text-sm text-muted-foreground">
            Setting new password for <strong>{user.email}</strong>
          </p>
          {error && <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">New Password *</label>
            <div className="relative">
              <input type={show ? 'text' : 'password'}
                className="w-full h-9 rounded-lg border border-input bg-background px-3 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="Min. 8 characters"
                value={password} onChange={e => setPassword(e.target.value)} />
              <button type="button" onClick={() => setShow(s => !s)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
                title={show ? 'লুকান' : 'দেখান'}>
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={onClose}
              className="flex-1 rounded-lg border py-2 text-sm font-medium hover:bg-muted">Cancel</button>
            <button onClick={handleReset} disabled={loading}
              className="flex-1 rounded-lg bg-primary text-primary-foreground py-2 text-sm font-semibold hover:bg-primary/90 disabled:opacity-60">
              {loading ? 'Resetting…' : 'Reset Password'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Delete Confirm Modal ──────────────────────────────────────────────────────
function DeleteUserModal({ user, onClose, onSuccess }: {
  user: User; onClose: () => void; onSuccess: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  const handleDelete = async () => {
    setError('');
    setLoading(true);
    try {
      await apiClient.delete(`/users/${user.id}`);
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      setError(msg ?? 'Failed to delete user');
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-card shadow-xl animate-fade-in">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold text-red-600">Delete User Account</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xl">✕</button>
        </div>
        <div className="p-6 space-y-4">
          {error && <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>}

          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
            Permanently delete <strong>{user.email}</strong>? This cannot be undone.
          </div>

          {user.memberProfile && (
            <p className="text-xs text-muted-foreground">
              Linked member <strong>{user.memberProfile.fullName}</strong> ({user.memberProfile.membershipNo}) will
              be kept — only the login account is removed.
            </p>
          )}

          <div className="flex gap-3 pt-1">
            <button onClick={onClose}
              className="flex-1 rounded-lg border py-2 text-sm font-medium hover:bg-muted">Cancel</button>
            <button onClick={handleDelete} disabled={loading}
              className="flex-1 rounded-lg bg-red-600 text-white py-2 text-sm font-semibold hover:bg-red-700 disabled:opacity-60">
              {loading ? 'Deleting…' : 'Delete Permanently'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export function UsersPage() {
  const [showAdd,    setShowAdd]    = useState(false);
  const [resetUser,  setResetUser]  = useState<User | null>(null);
  const [deleteUser, setDeleteUser] = useState<User | null>(null);
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuthStore();

  const { data, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const { data } = await apiClient.get('/users');
      return data.data as User[];
    },
    staleTime: 1000 * 60,
  });

  const users: User[] = data ?? [];
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['users'] });

  const handleToggleActive = async (user: User) => {
    const action = user.isActive ? 'deactivate' : 'activate';
    if (!confirm(`${action.charAt(0).toUpperCase() + action.slice(1)} ${user.email}?`)) return;
    try {
      await apiClient.patch(`/users/${user.id}`, { isActive: !user.isActive });
      refresh();
    } catch { alert('Failed to update user'); }
  };

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">User Accounts</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {users.length} accounts · Manage login access
          </p>
        </div>
        <button onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-2.5 text-sm font-semibold hover:bg-primary/90 shadow-sm">
          <Plus className="h-4 w-4" />Add User
        </button>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({length:5}).map((_,i) => (
            <div key={i} className="h-16 rounded-xl border bg-muted animate-pulse" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <ShieldCheck className="h-12 w-12 text-muted-foreground/30 mb-4" />
          <p className="font-semibold">No users found</p>
          <button onClick={() => setShowAdd(true)}
            className="mt-4 rounded-xl bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold hover:bg-primary/90">
            Add User
          </button>
        </div>
      ) : (
        <div className="rounded-xl border bg-card overflow-hidden shadow-sm">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-slate-800 text-white">
                {['User','Role','Member Profile','Last Login','Status','Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {users.map((u, i) => {
                const roleCfg = ROLE_CONFIG[u.role?.name] ?? ROLE_CONFIG.MEMBER;
                const isSelf  = u.id === currentUser?.id;
                return (
                  <tr key={u.id} className={cn('hover:bg-muted/30', i%2===0?'bg-background':'bg-slate-50/50')}>
                    {/* User */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-semibold">
                          {getInitials(u.memberProfile?.fullName ?? u.email)}
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{u.email}</p>
                          <p className="text-xs text-muted-foreground">
                            Joined {formatDate(u.createdAt)}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Role */}
                    <td className="px-4 py-3">
                      <span className={cn('rounded-full px-2.5 py-0.5 text-[10px] font-semibold', roleCfg.cls)}>
                        {roleCfg.label}
                      </span>
                    </td>

                    {/* Member Profile */}
                    <td className="px-4 py-3">
                      {u.memberProfile ? (
                        <div>
                          <p className="font-medium text-foreground">{u.memberProfile.fullName}</p>
                          <p className="text-xs font-mono text-muted-foreground">{u.memberProfile.membershipNo}</p>
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-xs">Not linked</span>
                      )}
                    </td>

                    {/* Last Login */}
                    <td className="px-4 py-3 text-muted-foreground text-xs">
                      {u.lastLoginAt ? formatDate(u.lastLoginAt) : 'Never'}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3">
                      <span className={cn('rounded-full px-2.5 py-0.5 text-[10px] font-semibold',
                        u.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600')}>
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        {/* Reset password */}
                        <button
                          onClick={() => setResetUser(u)}
                          className="flex items-center gap-1 rounded-lg bg-slate-100 text-slate-700 px-2.5 py-1 text-xs font-medium hover:bg-slate-200 transition-colors"
                          title="Reset password"
                        >
                          <KeyRound className="h-3 w-3" />Reset
                        </button>

                        {/* Activate / Deactivate */}
                        <button
                          onClick={() => handleToggleActive(u)}
                          className={cn(
                            'flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors',
                            u.isActive
                              ? 'bg-red-100 text-red-700 hover:bg-red-200'
                              : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                          )}
                        >
                          {u.isActive
                            ? <><UserX className="h-3 w-3" />Deactivate</>
                            : <><UserCheck className="h-3 w-3" />Activate</>
                          }
                        </button>

                        {/* Delete (hidden for your own account) */}
                        {!isSelf && (
                          <button
                            onClick={() => setDeleteUser(u)}
                            className="flex items-center gap-1 rounded-lg bg-red-50 text-red-700 px-2.5 py-1 text-xs font-medium hover:bg-red-100 transition-colors"
                            title="Delete account"
                          >
                            <Trash2 className="h-3 w-3" />Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {showAdd    && <AddUserModal    onClose={() => setShowAdd(false)}   onSuccess={refresh} />}
      {resetUser  && <ResetPasswordModal user={resetUser}  onClose={() => setResetUser(null)}  onSuccess={refresh} />}
      {deleteUser && <DeleteUserModal    user={deleteUser} onClose={() => setDeleteUser(null)} onSuccess={refresh} />}
    </div>
  );
}
