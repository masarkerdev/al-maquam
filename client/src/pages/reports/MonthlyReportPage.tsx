import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportsApi, downloadExcel } from '@/api/reports.api';
import { exportToPdf }    from '@/utils/pdfExport';
import { formatCurrency } from '@/lib/utils';
import { ReportTable }      from '@/components/reports/ReportTable';
import { ReportSummaryBar } from '@/components/reports/ReportSummaryBar';
import { ExportButtons }    from '@/components/reports/ExportButtons';
import type { MonthlyRow }  from '@/types/reports.types';

const MONTH_NAMES = ['January','February','March','April','May','June',
  'July','August','September','October','November','December'];

const STATUS_STYLES: Record<string,string> = {
  PAID:          'bg-emerald-100 text-emerald-700',
  PARTIAL:       'bg-amber-100   text-amber-700',
  PENDING:       'bg-slate-100   text-slate-600',
  WAIVED:        'bg-purple-100  text-purple-700',
  NOT_GENERATED: 'bg-gray-100    text-gray-500',
};

export function MonthlyReportPage() {
  const now   = new Date();
  const [year,  setYear]  = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  const { data, isLoading } = useQuery({
    queryKey: ['report', 'monthly', year, month],
    queryFn:  async () => { const { data } = await reportsApi.monthly(year, month); return data.data; },
    staleTime: 1000 * 60 * 5,
  });

  const rows = data?.rows ?? [];
  const s    = data?.summary;

  const handlePdf = () => exportToPdf({
    title:    `Monthly Contribution Report — ${MONTH_NAMES[month-1]} ${year}`,
    subtitle: s ? `Collection rate: ${s.collectionRate}%  |  ${s.totalMembers} members` : '',
    filename: `monthly-report-${year}-${month}`,
    columns: [
      { header: 'No.',         dataKey: 'membershipNo' },
      { header: 'Name',        dataKey: 'fullName', width: 40 },
      { header: 'Amount Due',  dataKey: 'amountDue',  currency: true, align: 'right' },
      { header: 'Amount Paid', dataKey: 'amountPaid', currency: true, align: 'right' },
      { header: 'Outstanding', dataKey: 'outstanding', currency: true, align: 'right' },
      { header: 'Status',      dataKey: 'status',     align: 'center' },
      { header: 'Paid On',     dataKey: 'paidAt' },
      { header: 'Method',      dataKey: 'paymentMethod' },
    ],
    rows: rows as unknown as Record<string, unknown>[],
    summaryRows: s ? [
      { label: 'Total Due',         value: s.totalDue   },
      { label: 'Total Collected',   value: s.totalPaid  },
      { label: 'Outstanding',       value: s.outstanding },
      { label: 'Collection Rate',   value: `${s.collectionRate}%` },
    ] : [],
  });

  const handleExcel = () => downloadExcel('monthly', `monthly-report-${year}-${month}`, { year, month });

  return (
    <div className="space-y-5">
      {/* Period selector */}
      <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4 shadow-sm">
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Year</label>
          <select value={year} onChange={e => setYear(Number(e.target.value))}
            className="h-9 rounded-lg border px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
            {Array.from({length:5},(_,i)=>now.getFullYear()-i).map(y=><option key={y}>{y}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Month</label>
          <select value={month} onChange={e => setMonth(Number(e.target.value))}
            className="h-9 rounded-lg border px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
            {MONTH_NAMES.map((n,i)=><option key={i+1} value={i+1}>{n}</option>)}
          </select>
        </div>
        <ExportButtons onPdf={handlePdf} onExcel={handleExcel} loading={isLoading} />
      </div>

      {/* Summary */}
      {s && (
        <ReportSummaryBar items={[
          { label: 'Total Members',   value: s.totalMembers,  accent: 'text-blue-700' },
          { label: 'Total Due',       value: s.totalDue,      accent: 'text-blue-700',    currency: true },
          { label: 'Total Collected', value: s.totalPaid,     accent: 'text-emerald-700', currency: true },
          { label: 'Outstanding',     value: s.outstanding,   accent: s.outstanding>0?'text-amber-700':'text-emerald-700', currency: true },
        ]} />
      )}

      {/* Status pills row */}
      {s && (
        <div className="flex flex-wrap gap-2 text-xs">
          {[
            { label:'Paid',          count:s.paid,         cls:'bg-emerald-100 text-emerald-700' },
            { label:'Partial',       count:s.partial,      cls:'bg-amber-100 text-amber-700' },
            { label:'Pending',       count:s.pending,      cls:'bg-slate-100 text-slate-600' },
            { label:'Not generated', count:s.notGenerated, cls:'bg-gray-100 text-gray-500' },
          ].map(p=>(
            <span key={p.label} className={`rounded-full px-3 py-1 font-semibold ${p.cls}`}>
              {p.label}: {p.count}
            </span>
          ))}
          <span className="ml-auto rounded-full bg-blue-100 px-3 py-1 font-semibold text-blue-700">
            Rate: {s.collectionRate}%
          </span>
        </div>
      )}

      {/* Table */}
      <ReportTable<MonthlyRow>
        columns={[
          { key: 'membershipNo', header: 'No.', width: 'w-24' },
          { key: 'fullName',     header: 'Name' },
          { key: 'amountDue',    header: 'Due',         align: 'right', render: v=>formatCurrency(Number(v)) },
          { key: 'amountPaid',   header: 'Paid',        align: 'right', render: v=><span className="text-emerald-700 font-semibold">{formatCurrency(Number(v))}</span> },
          { key: 'outstanding',  header: 'Outstanding', align: 'right', render: v=>Number(v)>0?<span className="text-amber-700">{formatCurrency(Number(v))}</span>:<span className="text-muted-foreground">—</span> },
          { key: 'status',       header: 'Status', align: 'center',
            render: v=><span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${STATUS_STYLES[String(v)]??''}`}>{String(v).replace('_',' ')}</span> },
          { key: 'paidAt',       header: 'Paid On', render: v=>v||'—' },
          { key: 'paymentMethod',header: 'Method',  render: v=>v||'—' },
        ]}
        rows={rows as unknown as Record<string, unknown>[]}
        loading={isLoading}
        rowKey={r=>r.membershipNo}
      />
    </div>
  );
}
