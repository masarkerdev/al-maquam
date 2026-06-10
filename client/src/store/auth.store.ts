/**
 * Zustand auth store
 * Holds the authenticated user and coordinates login / logout / token refresh.
 */

import { create } from 'zustand';
import { authApi } from '@/api/auth.api';
import { tokenManager } from '@/api/client';
import type { AuthUser } from '@/types/auth.types';
import type { Role } from '@/lib/constants';

interface AuthState {
  user:            AuthUser | null;
  isAuthenticated: boolean;
  isInitializing:  boolean; // true while the app is bootstrapping (silent refresh)

  // Actions
  initialize:    () => Promise<void>;
  login:         (email: string, password: string) => Promise<void>;
  logout:        () => Promise<void>;
  refreshUser:   () => Promise<void>;
  setUser:       (user: AuthUser) => void;

  // Helpers
  hasRole:       (...roles: Role[]) => boolean;
  isStaff:       () => boolean;
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  user:            null,
  isAuthenticated: false,
  isInitializing:  true,

  /** Called once at app startup — silently restores the session via cookie. */
  initialize: async () => {
    set({ isInitializing: true });
    try {
      const { data: tokenRes } = await authApi.refresh();
      tokenManager.set(tokenRes.data.accessToken);

      const { data: meRes } = await authApi.me();
      set({ user: meRes.data, isAuthenticated: true });
    } catch {
      tokenManager.clear();
      set({ user: null, isAuthenticated: false });
    } finally {
      set({ isInitializing: false });
    }
  },

  login: async (email, password) => {
    const { data } = await authApi.login({ email, password });
    tokenManager.set(data.data.accessToken);

    // Fetch full user profile after login
    const { data: meRes } = await authApi.me();
    set({ user: meRes.data, isAuthenticated: true });
  },

  logout: async () => {
    try { await authApi.logout(); } catch { /* ignore */ }
    tokenManager.clear();
    set({ user: null, isAuthenticated: false });
  },

  refreshUser: async () => {
    const { data } = await authApi.me();
    set({ user: data.data });
  },

  setUser: (user) => set({ user }),

  hasRole: (...roles) => {
    const { user } = get();
    return user ? roles.includes(user.role) : false;
  },

  isStaff: () => {
    return get().hasRole('SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT');
  },
}));

// Convenience selector hooks
export const useUser    = () => useAuthStore((s) => s.user);
export const useIsAuth  = () => useAuthStore((s) => s.isAuthenticated);
export const useHasRole = (...roles: Role[]) =>
  useAuthStore((s) => s.hasRole(...roles));
