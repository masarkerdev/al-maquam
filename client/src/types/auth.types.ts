import type { Role } from '@/lib/constants';

export interface MemberProfileSnap {
  id:           string;
  membershipNo: string;
  fullName:     string;
  status:       string;
  photoUrl:     string | null;
}

export interface AuthUser {
  id:            string;
  email:         string;
  role:          Role;
  isActive:      boolean;
  lastLoginAt:   string | null;
  createdAt:     string;
  memberProfile: MemberProfileSnap | null;
}

export interface LoginPayload {
  email:    string;
  password: string;
}

export interface LoginResponse {
  accessToken:  string;
  refreshToken: string;
  user:         Pick<AuthUser, 'id' | 'email' | 'role' | 'memberProfile'>;
}

export interface TokensResponse {
  accessToken:  string;
  refreshToken: string;
}
