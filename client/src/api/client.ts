/**
 * Axios instance with automatic token refresh.
 *
 * Access token  → stored in Zustand (in-memory; cleared on tab close)
 * Refresh token → httpOnly cookie set by the API server
 *
 * On 401: attempts one silent refresh via the cookie; retries the
 * original request with the new access token.
 */

import axios, {
  type AxiosError,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';
import { API_BASE } from '@/lib/constants';

// ── Axios instance ────────────────────────────────────────────────────────────

export const apiClient = axios.create({
  baseURL:        API_BASE,
  withCredentials: true, // send the refresh-token cookie on every request
  headers: { 'Content-Type': 'application/json' },
});

// ── Token management (in-memory) ─────────────────────────────────────────────

let _accessToken: string | null = null;

export const tokenManager = {
  get: ()           => _accessToken,
  set: (t: string)  => { _accessToken = t; },
  clear: ()         => { _accessToken = null; },
};

// ── Request interceptor — attach Bearer token ─────────────────────────────────

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = tokenManager.get();
  if (token && config.headers) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }
  return config;
});

// ── Response interceptor — silent refresh on 401 ──────────────────────────────

let isRefreshing = false;
let refreshQueue: Array<(token: string) => void> = [];

function subscribeToRefresh(cb: (token: string) => void) {
  refreshQueue.push(cb);
}
function resolveRefreshQueue(token: string) {
  refreshQueue.forEach((cb) => cb(token));
  refreshQueue = [];
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as AxiosRequestConfig & { _retry?: boolean };

    // Only attempt refresh on 401, and not on the refresh endpoint itself
    if (
      error.response?.status === 401 &&
      !original._retry &&
      !original.url?.includes('/auth/refresh') &&
      !original.url?.includes('/auth/login')
    ) {
      if (isRefreshing) {
        // Queue requests that arrive while a refresh is in progress
        return new Promise((resolve) => {
          subscribeToRefresh((newToken) => {
            if (original.headers) original.headers['Authorization'] = `Bearer ${newToken}`;
            resolve(apiClient(original));
          });
        });
      }

      original._retry  = true;
      isRefreshing      = true;

      try {
        const { data } = await apiClient.post<{
          success: boolean;
          data: { accessToken: string; refreshToken: string };
        }>('/auth/refresh');

        const newToken = data.data.accessToken;
        tokenManager.set(newToken);
        resolveRefreshQueue(newToken);

        if (original.headers) original.headers['Authorization'] = `Bearer ${newToken}`;
        return apiClient(original);
      } catch {
        tokenManager.clear();
        // Redirect to login — import lazily to avoid circular dep
        window.location.href = '/login';
        return Promise.reject(error);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);
