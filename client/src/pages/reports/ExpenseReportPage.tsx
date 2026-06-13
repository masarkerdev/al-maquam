import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportsApi, downloadExcel } from '@/api/reports.api';
import { exportToPdf }    from '@/utils/pdfExport';
import { formatCurrency } from '@/lib/utils';
import { ReportTable }      from '@/components/reports/ReportTable';
import { ReportSummaryBar } from '@/components/reports/ReportSummaryBar';
import { ExportButtons }    from '@/components/reports/ExportButtons';
import type { ExpenseRow }  from '@/types/reports.types';

const CATEGORIES = ['UTILITIES','SALARY','MAINTENANCE','EVENTS','CHARITY','SUPPLIES','RENT','OTHER'];
const STATUSES   = ['PENDING','APPROVED','REJECTED','PAID'];
const STATUS_CLS: Record<string,string> = {
  PAID:     'bg-emerald-100 text-emerald-700',
  APPROVED: 'bg-blue-100   text-blue-700',
  PENDING:  'bg-amber-100  text-amber-700',
  REJECTED: 'bg-red-100    text-red-600',
};

export function ExpenseReportPage() {
  const now = new Date();
  const [from,     setFrom]     = useState(`${now.getFullYear()}-01-01`);
  const [to,       setTo]       = useState(now.toISOString().split('T')[0]);
  const [category, setCategory] = useState('');
  const [status,   setStatus]   = useState('');

  const params: Record<string,string> = { from, to };
  if (category) params.category = category;
  if (status)   params.status   = status;

  const { data, isLoading } = useQuery({
    queryKey: ['report', 'expense', from, to, category, status],
    queryFn:  async () => { const { data } = await reportsApi.expenseReport(params); return data.data; },
    staleTime: 1000 * 60 * 5,
  });

  const rows = data?.rows ?? [];

  const handlePdf = () => exportToPdf({
    title:    'Expense Report',
    subtitle: `${from} to ${to}  |  ${rows.length} records`,
    filename: 'expense-report',
    landscape: true,
    columns: [
      { header: 'Date',        dataKey: 'expenseDate' },
      { header: 'Category',    dataKey: 'category' },
      { header: 'Title',       dataKey: 'title', width: 45 },
      { header: 'Amount(BDT)', dataKey: 'amount', currency: true, align: 'right' },
      { header: 'Status',      dataKey: 'status', align: 'center' },
      { header: 'Requested By',dataKey: 'requestedBy' },
      { header: 'Approved By', dataKey: 'approvedBy' },
    ],
    rows: rows as unknown as Record<string,unknown>[],
    summaryRows: [{ label: 'Grand Total', value: data?.grandTotal ?? 0 }],
  });

  const handleExcel = () => downloadExcel('expense-report', 'expense-report', params);

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4 shadow-sm">
        {[['From','date',from,setFrom],['To','date',to,setTo]].map(([label,type,val,set])=>(
          <div key={label as string} className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">{label as string}</label>
            <input type={type as string} value={val as string} onChange={e=>(set as (v:string)=>void)(e.target.value)}
              className="h-9 rounded-lg border px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
          </div>
        ))}
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Category</label>
          <select value={category} onChange={e=>setCategory(e.target.value)}
            className="h-9 rounded-lg border px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
            <option value="">All categories</option>
            {CATEGORIES.map(c=><option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Status</label>
          <select value={status} onChange={e=>setStatus(e.target.value)}
            className="h-9 rounded-lg border px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
            <option value="">All statuses</option>
            {STATUSES.map(s=><option key={s}>{s}</option>)}
          </select>
        </div>
        <ExportButtons onPdf={handlePdf} onExcel={handleExcel} loading={isLoading} />
      </div>

      {/* Summary */}
      {data && (
        <ReportSummaryBar items={[
          { label: 'Total Records', value: rows.length,       accent: 'text-blue-700' },
          { label: 'Grand Total',   value: data.grandTotal,   accent: 'text-red-600', currency: true },
          { label: 'Approved+Paid', value: (data.byStatus?.APPROVED?.total??0)+(data.byStatus?.PAID?.total??0), accent:'text-emerald-700', currency:true },
          { label: 'Pending',       value: data.byStatus?.PENDING?.total??0, accent:'text-amber-700', currency:true },
        ]} />
      )}

      {/* Table */}
      <ReportTable<ExpenseRow>
        columns={[
          { key: 'expenseDate', header: 'Date',     width: 'w-28' },
          { key: 'category',    header: 'Category', width: 'w-32' },
          { key: 'title',       header: 'Title' },
          { key: 'amount',      header: 'Amount (BDT)', align: 'right',
            render: v=><span className="font-semibold text-red-700">{formatCurrency(Number(v))}</span> },
          { key: 'status',      header: 'Status', align: 'center',
            render: v=><span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${STATUS_CLS[String(v)]??''}`}>{String(v)}</span> },
          { key: 'requestedBy', header: 'Requested By' },
          { key: 'approvedBy',  header: 'Approved By', render: v=>v||'—' },
          { key: 'approvedAt',  header: 'Approved On', render: v=>v||'—' },
        ]}
        rows={rows as unknown as Record<string, unknown>[]}
        loading={isLoading}
        rowKey={r=>r.id}
        landscape
      />
    </div>
  );
}
