import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportsApi, downloadExcel } from '@/api/reports.api';
import { exportToPdf }    from '@/utils/pdfExport';
import { formatCurrency } from '@/lib/utils';
import { ReportTable }       from '@/components/reports/ReportTable';
import { ReportSummaryBar }  from '@/components/reports/ReportSummaryBar';
import { ExportButtons }     from '@/components/reports/ExportButtons';
import type { MemberWiseRow } from '@/types/reports.types';

const STATUS_BADGE: Record<string,string> = {
  ACTIVE:    'bg-emerald-100 text-emerald-700',
  INACTIVE:  'bg-slate-100 text-slate-600',
  SUSPENDED: 'bg-red-100 text-red-600',
};

const RATE_COLOR = (r: number) =>
  r >= 80 ? 'text-emerald-600' : r >= 50 ? 'text-amber-600' : 'text-red-500';

export function MemberWiseReportPage() {
  const [q, setQ]           = useState('');
  const [status, setStatus] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['report', 'member-wise', q, status],
    queryFn:  async () => {
      const p: Record<string,string> = {};
      if (q)      p.q      = q;
      if (status) p.status = status;
      const { data } = await reportsApi.memberWise(p);
      return data.data;
    },
    staleTime: 1000 * 60 * 5,
  });

  const rows = data?.rows ?? [];

  const handlePdf = () => exportToPdf({
    title:    'Member-Wise Contribution Report',
    subtitle: `${rows.length} members · Generated ${new Date().toLocaleDateString()}`,
    filename: 'member-wise-report',
    landscape: true,
    columns: [
      { header: 'No.',           dataKey: 'membershipNo' },
      { header: 'Name',          dataKey: 'fullName',      width: 40 },
      { header: 'Status',        dataKey: 'status' },
      { header: 'Months',        dataKey: 'monthsElapsed', align: 'center' },
      { header: 'Expected (BDT)',dataKey: 'expectedTotal',  currency: true, align: 'right' },
      { header: 'Paid (BDT)',    dataKey: 'totalPaid',      currency: true, align: 'right' },
      { header: 'Outstanding',   dataKey: 'outstanding',    currency: true, align: 'right' },
      { header: 'Rate %',        dataKey: 'collectionRate', align: 'center' },
    ],
    rows: rows as unknown as Record<string, unknown>[],
    summaryRows: data ? [
      { label: 'Total Expected',    value: data.totals.expectedTotal },
      { label: 'Total Paid',        value: data.totals.totalPaid },
      { label: 'Total Outstanding', value: data.totals.outstanding },
    ] : [],
  });

  const handleExcel = () => downloadExcel('member-wise', 'member-wise-report', { q, status });

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4 shadow-sm">
        <div className="flex-1 min-w-[160px] space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Search</label>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Name, membership no, phone…"
            className="h-9 w-full rounded-lg border px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Status</label>
          <select value={status} onChange={e => setStatus(e.target.value)}
            className="h-9 rounded-lg border px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
            <option value="">All statuses</option>
            {['ACTIVE','INACTIVE','SUSPENDED'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <ExportButtons onPdf={handlePdf} onExcel={handleExcel} loading={isLoading} />
      </div>

      {/* Summary */}
      {data && (
        <ReportSummaryBar items={[
          { label: 'Members',         value: rows.length,              accent: 'text-blue-700' },
          { label: 'Total Expected',  value: data.totals.expectedTotal, accent: 'text-blue-700', currency: true },
          { label: 'Total Paid',      value: data.totals.totalPaid,    accent: 'text-emerald-700', currency: true },
          { label: 'Outstanding',     value: data.totals.outstanding,  accent: 'text-amber-700', currency: true },
        ]} />
      )}

      {/* Table */}
      <ReportTable<MemberWiseRow>
        columns={[
          { key: 'membershipNo',  header: 'No.',           width: 'w-24' },
          { key: 'fullName',      header: 'Name' },
          { key: 'phone',         header: 'Phone',         width: 'w-32' },
          { key: 'status',        header: 'Status',        align: 'center',
            render: v => <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${STATUS_BADGE[String(v)] ?? ''}`}>{String(v)}</span> },
          { key: 'monthsElapsed', header: 'Months',        align: 'center' },
          { key: 'expectedTotal', header: 'Expected',      align: 'right',
            render: v => formatCurrency(Number(v)) },
          { key: 'totalPaid',     header: 'Paid',          align: 'right',
            render: v => <span className="text-emerald-700 font-semibold">{formatCurrency(Number(v))}</span> },
          { key: 'outstanding',   header: 'Outstanding',   align: 'right',
            render: v => Number(v) > 0 ? <span className="text-amber-700 font-semibold">{formatCurrency(Number(v))}</span> : <span className="text-emerald-600">—</span> },
          { key: 'collectionRate', header: 'Rate %',       align: 'center',
            render: v => <span className={`font-semibold ${RATE_COLOR(Number(v))}`}>{v}%</span> },
        ]}
        rows={rows as unknown as Record<string, unknown>[]}
        loading={isLoading}
        rowKey={r => r.membershipNo}
      />
    </div>
  );
}
