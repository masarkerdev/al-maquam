// ── Backend response shapes ────────────────────────────────────────────────────

export interface ActivityLogEntry {
  id:        string;
  action:    string;
  entity:    string;
  entityId:  string | null;
  changes:   unknown;
  ipAddress: string | null;
  createdAt: string;
  user:      { email: string } | null;
}

export interface AdminDashboardData {
  activeMembers: number;
  currentMonth: {
    year:      number;
    month:     number;
    due:       number;
    collected: number;
    donations: number;
  };
  pendingExpenses: {
    count:  number;
    amount: number;
  };
  netBalance:     number;
  recentActivity: ActivityLogEntry[];
}

export interface MemberStatsData {
  total:          number;
  active:         number;
  inactive:       number;
  suspended:      number;
  deleted:        number;
  newThisMonth:   number;
  withAccount:    number;
  withoutAccount: number;
  withPhoto:      number;
  withoutPhoto:   number;
}

export interface FinancialSummaryData {
  contributionIncome: number;
  donationIncome:     number;
  totalIncome:        number;
  totalExpenses:      number;
  netBalance:         number;
}

export interface ExpenseMonthPoint {
  month:     number;
  monthName: string;
  count:     number;
  total:     number;
}

export interface ExpenseYearlyData {
  year:         number;
  approvedOnly: boolean;
  summary: {
    grandTotal:    number;
    totalCount:    number;
    avgMonthly:    number;
    activeMonths:  number;
    peakMonth:     { month: number; monthName: string; total: number } | null;
    topCategory:   { category: string; label: string; total: number } | null;
  };
  byMonth:    ExpenseMonthPoint[];
  byCategory: {
    category:   string;
    label:      string;
    color:      string;
    icon:       string;
    count:      number;
    total:      number;
    percentage: number;
    byMonth:    Record<number, number>;
  }[];
  topExpenses: {
    id:           string;
    category:     string;
    categoryMeta: { label: string; color: string };
    title:        string;
    amount:       number;
    status:       string;
    expenseDate:  string;
  }[];
}

export interface ContributionMonthlyData {
  period: {
    year:      number;
    month:     number;
    monthName: string;
    label:     string;
  };
  ratePerMember: number;
  summary: {
    totalMembers:    number;
    PAID:            number;
    PARTIAL:         number;
    PENDING:         number;
    WAIVED:          number;
    NOT_GENERATED:   number;
    totalDue:        number;
    totalCollected:  number;
    totalOutstanding: number;
    collectionRate:  number;
  };
}

// ── Derived chart shapes ───────────────────────────────────────────────────────

export interface CollectionChartPoint {
  month:          string;   // "Jan", "Feb", …
  monthFull:      string;   // "January", …
  totalDue:       number;
  totalCollected: number;
  collectionRate: number;
}

export interface ExpenseChartPoint {
  month:    string;
  total:    number;
  count:    number;
}

// ── Member dashboard shapes ────────────────────────────────────────────────────

export type ContributionStatus = 'PENDING' | 'PARTIAL' | 'PAID' | 'WAIVED';
export type NoticePriority     = 'NORMAL' | 'IMPORTANT' | 'URGENT';
export type PaymentMethod      = 'CASH' | 'BANK' | 'MOBILE' | 'OTHER';

export interface MemberContribution {
  id:            string;
  periodYear:    number;
  periodMonth:   number;
  type?:         "MONTHLY" | "SPECIAL";
  title?:        string;
  amountDue:     number;
  amountPaid:    number;
  status:        ContributionStatus;
  paidAt:        string | null;
  paymentMethod: PaymentMethod | null;
  referenceNo:   string | null;
  note:          string | null;
  createdAt:     string;
}

export interface MemberNotice {
  id:          string;
  title:       string;
  body:        string;
  audience:    string;
  priority:    NoticePriority;
  isPublished: boolean;
  publishedAt: string | null;
  expiresAt:   string | null;
  createdAt:   string;
}

export interface MemberMeeting {
  id:          string;
  title:       string;
  agenda:      string | null;
  location:    string | null;
  scheduledAt: string;
  status:      string;
}

export interface MemberDashboardData {
  profile: {
    id:                        string;
    membershipNo:              string;
    fullName:                  string;
    status:                    string;
    monthlyContributionAmount: number;
  };
  outstanding:     number;
  dues:            MemberContribution[];    // PENDING + PARTIAL
  paymentHistory:  MemberContribution[];   // last 12 PAID
  notices:         MemberNotice[];
  upcomingMeetings: MemberMeeting[];
  foundation?: {
    contributionIncome: number;
    donationIncome:     number;
    totalIncome:        number;
    totalExpenses:      number;
    netBalance:         number;
  };
  equity?: {
    capital:          number;
    sharePercent:     number;
    shareOfGain:      number;
    currentValue:     number;
    totalDistributed: number;
    distributions: {
      title:        string;
      asOfDate:     string;
      mode:         string;
      sharePercent: number;
      amount:       number;
    }[];
    fund: {
      totalCapital:      number;
      totalInvested:     number;
      totalCurrentValue: number;
      totalGain:         number;
    };
  };
  shareProjects?: {
    projectId:        string;
    title:            string;
    status:           string;
    unitPrice:        number;
    units:            number;
    paidUnits:        number;
    amountPaid:       number;
    due:              number;
    ownershipPercent: number;
    currentValue:     number;
    gain:             number;
  }[];
}

export interface MemberDueData {
  member: {
    id:           string;
    membershipNo: string;
    fullName:     string;
    phone:        string;
    joinDate:     string;
    status:       string;
  };
  asOf: {
    year:      number;
    month:     number;
    label:     string;
  };
  ratePerMonth:       number;
  monthsElapsed:      number;
  expectedTotal:      number;
  totalPaid:          number;
  specialPaid:        number;
  outstanding:        number;
  contributionCount:  number;
  unpaidContributions: {
    id:          string;
    periodYear:  number;
    periodMonth: number;
    amountDue:   number;
    amountPaid:  number;
    status:      ContributionStatus;
    paidAt:      string | null;
    balance:     number;
    label:       string;
  }[];
}
