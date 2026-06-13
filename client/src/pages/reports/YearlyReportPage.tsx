import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportsApi, downloadExcel } from '@/api/reports.api';
import { exportToPdf }    from '@/utils/pdfExport';
import { formatCurrency } from '@/lib/utils';
import { ReportTable }       from '@/components/reports/ReportTable';
import { ReportSummaryBar }  from '@/components/reports/ReportSummaryBar';
import { ExportButtons }     from '@/components/reports/ExportButtons';
import type { YearlyMonthRow } from '@/types/reports.types';

export function YearlyReportPage() {
  const [year, setYear]   = useState(new Date().getFullYear());
  const [view, setView]   = useState<'monthly' | 'members'>('monthly');

  const { data, isLoading } = useQuery({
    queryKey: ['report', 'yearly', year],
    queryFn:  async () => { const { data } = await reportsApi.yearly(year); return data.data; },
    staleTime: 1000 * 60 * 5,
  });

  const s = data?.summary;

  const handlePdf = () => {
    if (view === 'monthly') {
      exportToPdf({
        title:    `Yearly Contribution Report — ${year}`,
        subtitle: s ? `Collection rate: ${s.collectionRate}%` : '',
        filename: `yearly-report-${year}`,
        columns: [
          { header: 'Month',        dataKey: 'monthName' },
          { header: 'Billed',       dataKey: 'count',          align: 'center' },
          { header: 'Total Due',    dataKey: 'due',            currency: true, align: 'right' },
          { header: 'Total Paid',   dataKey: 'paid',           currency: true, align: 'right' },
          { header: 'Outstanding',  dataKey: 'outstanding',    currency: true, align: 'right' },
          { header: 'Rate %',       dataKey: 'collectionRate', align: 'center' },
        ],
        rows: (data?.monthlyRows ?? []) as unknown as Record<string,unknown>[],
        summaryRows: s ? [
          { label: 'Grand Total Due',  value: s.totalDue },
          { label: 'Grand Total Paid', value: s.totalPaid },
          { label: 'Outstanding',      value: s.outstanding },
        ] : [],
      });
    }
  };

  const handleExcel = () => downloadExcel('yearly', `yearly-report-${year}`, { year });

  const RATE_CLS = (r:number) => r>=80?'text-emerald-600':r>=50?'text-amber-600':'text-red-500';

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4 shadow-sm">
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Year</label>
          <select value={year} onChange={e=>setYear(Number(e.target.value))}
            className="h-9 rounded-lg border px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
            {Array.from({length:5},(_,i)=>new Date().getFullYear()-i).map(y=><option key={y}>{y}</option>)}
          </select>
        </div>
        <div className="flex rounded-lg border overflow-hidden">
          {(['monthly','members'] as const).map(v=>(
            <button key={v} onClick={()=>setView(v)}
              className={`px-4 py-2 text-xs font-semibold transition-colors capitalize
                ${view===v?'bg-primary text-primary-foreground':'bg-background hover:bg-muted'}`}>
              {v==='monthly'?'Monthly Trend':'Per Member'}
            </button>
          ))}
        </div>
        <div className="ml-auto">
          <ExportButtons onPdf={handlePdf} onExcel={handleExcel} loading={isLoading} />
        </div>
      </div>

      {/* Summary */}
      {s && (
        <ReportSummaryBar items={[
          { label: 'Active Members',  value: s.activeMembers,   accent: 'text-blue-700' },
          { label: 'Total Due',       value: s.totalDue,        accent: 'text-blue-700',    currency: true },
          { label: 'Total Collected', value: s.totalPaid,       accent: 'text-emerald-700', currency: true },
          { label: 'Collection Rate', value: `${s.collectionRate}%`, accent: RATE_CLS(s.collectionRate) },
        ]} />
      )}

      {/* Monthly trend table */}
      {view === 'monthly' && (
        <ReportTable<YearlyMonthRow>
          columns={[
            { key: 'monthName',      header: 'Month' },
            { key: 'count',          header: 'Billed',      align: 'center' },
            { key: 'due',            header: 'Total Due',   align: 'right', render: v=>formatCurrency(Number(v)) },
            { key: 'paid',           header: 'Total Paid',  align: 'right', render: v=><span className="text-emerald-700 font-semibold">{formatCurrency(Number(v))}</span> },
            { key: 'outstanding',    header: 'Outstanding', align: 'right', render: v=>Number(v)>0?<span className="text-amber-700">{formatCurrency(Number(v))}</span>:<span className="text-muted-foreground">—</span> },
            { key: 'collectionRate', header: 'Rate %',      align: 'center', render: v=><span className={`font-semibold ${RATE_CLS(Number(v))}`}>{v}%</span> },
          ]}
          rows={(data?.monthlyRows ?? []) as unknown as Record<string, unknown>[]}
          loading={isLoading}
          rowKey={r=>String(r.month)}
        />
      )}

      {/* Per-member table */}
      {view === 'members' && (
        <ReportTable
          columns={[
            { key: 'membershipNo',  header: 'No.' },
            { key: 'fullName',      header: 'Name' },
            { key: 'totalDue',      header: 'Total Due',   align: 'right', render: v=>formatCurrency(Number(v)) },
            { key: 'totalPaid',     header: 'Total Paid',  align: 'right', render: v=><span className="text-emerald-700 font-semibold">{formatCurrency(Number(v))}</span> },
            { key: 'outstanding',   header: 'Outstanding', align: 'right', render: v=>Number(v)>0?<span className="text-amber-700">{formatCurrency(Number(v))}</span>:<span className="text-muted-foreground">—</span> },
            { key: 'paidMonths',    header: 'Paid Months', align: 'center' },
            { key: 'collectionRate',header: 'Rate %',      align: 'center', render: v=><span className={`font-semibold ${RATE_CLS(Number(v))}`}>{v}%</span> },
          ]}
          rows={(data?.memberRows ?? []) as unknown as Record<string, unknown>[]}
          loading={isLoading}
          rowKey={r=>String(r.membershipNo)}
        />
      )}
    </div>
  );
}
