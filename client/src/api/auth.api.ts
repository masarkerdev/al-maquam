import { apiClient } from './client';
import type {
  LoginPayload,
  LoginResponse,
  AuthUser,
  TokensResponse,
} from '@/types/auth.types';
import type { ApiResponse } from '@/types/api.types';

export const authApi = {
  login: (payload: LoginPayload) =>
    apiClient.post<ApiResponse<LoginResponse>>('/auth/login', payload),

  refresh: () =>
    apiClient.post<ApiResponse<TokensResponse>>('/auth/refresh'),

  logout: () =>
    apiClient.post<ApiResponse<null>>('/auth/logout'),

  me: () =>
    apiClient.get<ApiResponse<AuthUser>>('/auth/me'),

  forgotPassword: (email: string) =>
    apiClient.post<ApiResponse<null>>('/auth/forgot-password', { email }),

  resetPassword: (token: string, newPassword: string, confirmPassword: string) =>
    apiClient.post<ApiResponse<null>>('/auth/reset-password', {
      token,
      newPassword,
      confirmPassword,
    }),

  changePassword: (currentPassword: string, newPassword: string, confirmPassword: string) =>
    apiClient.post<ApiResponse<null>>('/auth/change-password', {
      currentPassword,
      newPassword,
      confirmPassword,
    }),
};
