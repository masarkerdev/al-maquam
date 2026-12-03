export const API_BASE = import.meta.env.VITE_API_URL ?? '/api/v1';

export const APP_NAME  = 'আল মাকাম ফাউন্ডেশন';
export const APP_SHORT = 'AMF';

export const ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN:       'ADMIN',
  ACCOUNTANT:  'ACCOUNTANT',
  MEMBER:      'MEMBER',
} as const;

export type Role = keyof typeof ROLES;

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: 'সুপার অ্যাডমিন',
  ADMIN:       'অ্যাডমিন',
  ACCOUNTANT:  'হিসাবরক্ষক',
  MEMBER:      'সদস্য',
};

export const ROLE_COLORS: Record<Role, string> = {
  SUPER_ADMIN: 'bg-red-100 text-red-700',
  ADMIN:       'bg-blue-100 text-blue-700',
  ACCOUNTANT:  'bg-green-100 text-green-700',
  MEMBER:      'bg-gray-100 text-gray-700',
};

// ── Bengali month names (index 0 = January) ──────────────────────────────────
// Use MONTH_NAMES[monthNumber - 1] when you have a 1-12 month number.
export const MONTH_NAMES = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
];

export const MONTH_NAMES_SHORT = [
  'জানু', 'ফেব', 'মার্চ', 'এপ্রি', 'মে', 'জুন',
  'জুল', 'আগ', 'সেপ্ট', 'অক্টো', 'নভে', 'ডিসে',
];

// ── Status labels (used across contributions, members, etc.) ──────────────────
export const STATUS_LABELS: Record<string, string> = {
  // Member statuses
  ACTIVE:    'সক্রিয়',
  INACTIVE:  'নিষ্ক্রিয়',
  SUSPENDED: 'স্থগিত',
  // Contribution statuses
  PENDING:   'বাকি',
  PARTIAL:   'আংশিক',
  PAID:      'পরিশোধিত',
  WAIVED:    'মওকুফ',
};

/** Safe lookup: returns the Bengali label if known, else the original text. */
export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}
