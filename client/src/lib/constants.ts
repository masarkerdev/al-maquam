export const API_BASE = import.meta.env.VITE_API_URL ?? '/api/v1';

export const APP_NAME  = 'Al Maqam Foundation';
export const APP_SHORT = 'AMF';

export const ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN:       'ADMIN',
  ACCOUNTANT:  'ACCOUNTANT',
  MEMBER:      'MEMBER',
} as const;

export type Role = keyof typeof ROLES;

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN:       'Admin',
  ACCOUNTANT:  'Accountant',
  MEMBER:      'Member',
};

export const ROLE_COLORS: Record<Role, string> = {
  SUPER_ADMIN: 'bg-red-100 text-red-700',
  ADMIN:       'bg-blue-100 text-blue-700',
  ACCOUNTANT:  'bg-green-100 text-green-700',
  MEMBER:      'bg-gray-100 text-gray-700',
};
