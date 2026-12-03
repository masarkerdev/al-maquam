import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Convert any English digits (0-9) inside a string/number to Bengali digits (০-৯).
 * Used everywhere numbers are shown so the whole app reads in Bengali.
 */
export function toBengaliDigits(input: string | number): string {
  const en = '0123456789';
  const bn = '০১২৩৪৫৬৭৮৯';
  return String(input).replace(/[0-9]/g, (d) => bn[en.indexOf(d)]);
}

/** Format an amount as Bengali currency, e.g. 5000 → "৳৫,০০০". */
export function formatCurrency(amount: number, symbol = '৳'): string {
  const grouped = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount || 0);
  return `${symbol}${toBengaliDigits(grouped)}`;
}

/**
 * Format a date in Bengali (Bengali month names + Bengali digits).
 * Honours the same options callers already pass (month: 'short' | 'long', etc.).
 */
export function formatDate(date: string | Date, options?: Intl.DateTimeFormatOptions): string {
  try {
    return new Intl.DateTimeFormat('bn-BD', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      ...options,
    }).format(new Date(date));
  } catch {
    // Fallback: English format with Bengali digits if the runtime lacks bn-BD.
    const en = new Intl.DateTimeFormat('en-GB', {
      year: 'numeric', month: 'short', day: 'numeric', ...options,
    }).format(new Date(date));
    return toBengaliDigits(en);
  }
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}
