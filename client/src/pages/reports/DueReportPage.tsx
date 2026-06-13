import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportsApi, downloadExcel } from '@/api/reports.api';
import { exportToPdf }   from '@/utils/pdfExport';
import { formatCurrency } from '@/lib/utils';
import { ReportTable }      from '@/components/reports/ReportTable';
import { ReportSummaryBar } from '@/components/reports/ReportSummaryBar';
import { ExportButtons }    from '@/components/reports/ExportButtons';
import type { DueRow }      from '@/types/reports.types';

const MONTH_NAMES = ['January','February','March','April','May','June',
  'July','August','September','October','November','December'];
const RATE_CLS = (r:number) => r>=80?'text-emerald-600':r>=50?'text-amber-600':'text-red-500';

export function DueReportPage() {
  const now = new Date();
  const [year,  setYear]  = useState<number|undefined>(undefined);
  const [month, setMonth] = useState<number|undefined>(undefined);

  const params: Record<string,string> = {};
  if (year)  params.year  = String(year);
  if (month) params.month = String(month);

  const { data, isLoading } = useQuery({
    queryKey: ['report', 'due', year, month],
    queryFn:  async () => { const { data } = await reportsApi.dueReport(params); return data.data; },
    staleTime: 1000 * 60 * 5,
  });

  const rows = data?.rows ?? [];

  const handlePdf = () => exportToPdf({
    title:    `Due Report — As of ${data?.asOf ?? ''}`,
    subtitle: `${rows.length} members with outstanding dues`,
    filename: 'due-report',
    landscape: true,
    columns: [
      { header: 'No.',           dataKey: 'membershipNo' },
      { header: 'Name',          dataKey: 'fullName', width: 35 },
      { header: 'Phone',         dataKey: 'phone' },
      { header: 'Months',        dataKey: 'monthsElapsed', align: 'center' },
      { header: 'Expected(BDT)', dataKey: 'expectedTotal', currency: true, align: 'right' },
      { header: 'Paid(BDT)',     dataKey: 'totalPaid',     currency: true, align: 'right' },
      { header: 'Outstanding',   dataKey: 'outstanding',   currency: true, align: 'right' },
      { header: 'Rate %',        dataKey: 'collectionRate', align: 'center' },
      { header: 'Unpaid Periods',dataKey: 'unpaidPeriods', width: 50 },
    ],
    rows: rows as unknown as Record<string,unknown>[],
    summaryRows: data ? [
      { label: 'Total Expected',    value: data.totals.expectedTotal },
      { label: 'Total Paid',        value: data.totals.totalPaid },
      { label: 'Total Outstanding', value: data.totals.outstanding },
    ] : [],
  });

  const handleExcel = () => downloadExcel('due-report', 'due-report', params);

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4 shadow-sm">
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Up to Year</label>
          <select value={year??''} onChange={e=>setYear(e.target.value?Number(e.target.value):undefined)}
            className="h-9 rounded-lg border px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
            <option value="">Current ({now.getFullYear()})</option>
            {Array.from({length:5},(_,i)=>now.getFullYear()-i).map(y=><option key={y}>{y}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Up to Month</label>
          <select value={month??''} onChange={e=>setMonth(e.target.value?Number(e.target.value):undefined)}
            className="h-9 rounded-lg border px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
            <option value="">Current ({MONTH_NAMES[now.getMonth()]})</option>
            {MONTH_NAMES.map((n,i)=><option key={i+1} value={i+1}>{n}</option>)}
          </select>
        </div>

        {data?.asOf && (
          <div className="flex-1 flex items-end">
            <span className="text-sm text-muted-foreground">
              Showing dues as of <strong>{data.asOf}</strong>
            </span>
          </div>
        )}

        <ExportButtons onPdf={handlePdf} onExcel={handleExcel} loading={isLoading} />
      </div>

      {/* Summary */}
      {data && (
        <ReportSummaryBar items={[
          { label: 'Members in Default', value: rows.length,               accent: 'text-red-700' },
          { label: 'Total Expected',     value: data.totals.expectedTotal, accent: 'text-blue-700', currency: true },
          { label: 'Total Paid',         value: data.totals.totalPaid,     accent: 'text-emerald-700', currency: true },
          { label: 'Total Outstanding',  value: data.totals.outstanding,   accent: 'text-amber-700', currency: true },
        ]} />
      )}

      {/* Empty state */}
      {!isLoading && rows.length === 0 && (
        <div className="rounded-xl border bg-emerald-50 border-emerald-200 p-10 text-center">
          <p className="text-base font-semibold text-emerald-800">All dues are cleared! 🎉</p>
          <p className="mt-1 text-sm text-emerald-700">No members with outstanding balances.</p>
        </div>
      )}

      {/* Table */}
      {(isLoading || rows.length > 0) && (
        <ReportTable<DueRow>
          columns={[
            { key: 'membershipNo',   header: 'No.',         width: 'w-24' },
            { key: 'fullName',       header: 'Name' },
            { key: 'phone',          header: 'Phone',       width: 'w-32' },
            { key: 'monthsElapsed',  header: 'Months',      align: 'center' },
            { key: 'expectedTotal',  header: 'Expected',    align: 'right', render: v=>formatCurrency(Number(v)) },
            { key: 'totalPaid',      header: 'Paid',        align: 'right', render: v=><span className="text-emerald-700">{formatCurrency(Number(v))}</span> },
            { key: 'outstanding',    header: 'Outstanding', align: 'right',
              render: v=><span className="font-bold text-amber-700">{formatCurrency(Number(v))}</span> },
            { key: 'collectionRate', header: 'Rate %',      align: 'center',
              render: v=><span className={`font-semibold ${RATE_CLS(Number(v))}`}>{v}%</span> },
            { key: 'unpaidCount',    header: 'Unpaid',      align: 'center',
              render: v=><span className="rounded-full bg-red-100 text-red-700 px-2 text-xs font-semibold">{v}</span> },
            { key: 'lastPaidAt',     header: 'Last Paid',   render: v=>v||<span className="text-muted-foreground">Never</span> },
          ]}
          rows={rows as unknown as Record<string, unknown>[]}
          loading={isLoading}
          rowKey={r=>r.membershipNo}
        />
      )}
    </div>
  );
}
