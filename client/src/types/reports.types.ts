export interface MemberWiseRow {
  [key: string]: unknown;
  membershipNo:   string;
  fullName:       string;
  phone:          string;
  email:          string;
  joinDate:       string;
  status:         string;
  monthsElapsed:  number;
  expectedTotal:  number;
  totalPaid:      number;
  outstanding:    number;
  paidCount:      number;
  pendingCount:   number;
  collectionRate: number;
}
export interface MemberWiseReport {
  rows: MemberWiseRow[];
  totals: { expectedTotal: number; totalPaid: number; outstanding: number };
  generatedAt: string;
}

export interface MonthlyRow {
  [key: string]: unknown;
  membershipNo:  string;
  fullName:      string;
  phone:         string;
  amountDue:     number;
  amountPaid:    number;
  outstanding:   number;
  status:        string;
  paidAt:        string;
  paymentMethod: string;
  referenceNo:   string;
}
export interface MonthlyReport {
  rows: MonthlyRow[];
  summary: {
    period: string; totalMembers: number; totalDue: number; totalPaid: number;
    outstanding: number; collectionRate: number;
    paid: number; partial: number; pending: number; notGenerated: number;
  };
  generatedAt: string;
}

export interface YearlyMonthRow {
  [key: string]: unknown;
  month: number; monthName: string; due: number; paid: number;
  outstanding: number; count: number; collectionRate: number;
}
export interface YearlyMemberRow {
  [key: string]: unknown;
  membershipNo: string; fullName: string; totalDue: number;
  totalPaid: number; outstanding: number; paidMonths: number; collectionRate: number;
}
export interface YearlyReport {
  year: number;
  monthlyRows: YearlyMonthRow[];
  memberRows:  YearlyMemberRow[];
  summary: { totalDue: number; totalPaid: number; outstanding: number; collectionRate: number; activeMembers: number };
  generatedAt: string;
}

export interface ExpenseRow {
  [key: string]: unknown;
  id: string; expenseDate: string; category: string; title: string;
  description: string; amount: number; status: string;
  requestedBy: string; approvedBy: string; approvedAt: string;
}
export interface ExpenseReport {
  rows:        ExpenseRow[];
  byStatus:    Record<string, { count: number; total: number }>;
  byCategory:  Record<string, { count: number; total: number }>;
  grandTotal:  number;
  generatedAt: string;
}

export interface DueRow {
  [key: string]: unknown;
  membershipNo:  string; fullName: string; phone: string; email: string;
  joinDate:      string; monthsElapsed: number; expectedTotal: number;
  totalPaid:     number; outstanding: number; lastPaidAt: string;
  unpaidPeriods: string; unpaidCount: number; collectionRate: number;
}
export interface DueReport {
  rows:   DueRow[];
  totals: { expectedTotal: number; totalPaid: number; outstanding: number };
  asOf:   string;
  generatedAt: string;
}
