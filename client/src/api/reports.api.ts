import { apiClient } from './client';
import type { ApiResponse } from '@/types/api.types';
import type {
  MemberWiseReport, MonthlyReport, YearlyReport, ExpenseReport, DueReport,
} from '@/types/reports.types';

// ── JSON data ──────────────────────────────────────────────────────────────────
export const reportsApi = {
  memberWise:    (params?: Record<string,string>) =>
    apiClient.get<ApiResponse<MemberWiseReport>>('/reports/member-wise', { params }),

  monthly:       (year: number, month: number) =>
    apiClient.get<ApiResponse<MonthlyReport>>('/reports/monthly', { params: { year, month } }),

  yearly:        (year: number) =>
    apiClient.get<ApiResponse<YearlyReport>>('/reports/yearly', { params: { year } }),

  expenseReport: (params?: Record<string,string>) =>
    apiClient.get<ApiResponse<ExpenseReport>>('/reports/expense-report', { params }),

  dueReport:     (params?: Record<string,string>) =>
    apiClient.get<ApiResponse<DueReport>>('/reports/due-report', { params }),
};

// ── Excel download helper ─────────────────────────────────────────────────────
// Calls the backend with format=excel; response is a blob → triggers download.
export async function downloadExcel(
  endpoint: string,
  filename: string,
  params:   Record<string, string | number | undefined> = {},
) {
  const cleanParams: Record<string, string> = { format: 'excel' };
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') cleanParams[k] = String(v);
  }

  const response = await apiClient.get(`/reports/${endpoint}`, {
    params: cleanParams,
    responseType: 'blob',
    headers: { Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
  });

  // Adjust params to include format
  const url = URL.createObjectURL(new Blob([response.data]));
  const a   = document.createElement('a');
  a.href        = url;
  a.download    = `${filename}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}
