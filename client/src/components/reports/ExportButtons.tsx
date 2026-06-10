/**
 * Shared export button group — PDF (client-side) and Excel (backend stream).
 */
import { useState } from 'react';
import { FileDown, FileSpreadsheet, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  onPdf:   () => void;
  onExcel: () => Promise<void>;
  loading?: boolean;
}

export function ExportButtons({ onPdf, onExcel, loading }: Props) {
  const [excelLoading, setExcelLoading] = useState(false);

  const handleExcel = async () => {
    setExcelLoading(true);
    try { await onExcel(); } finally { setExcelLoading(false); }
  };

  if (loading) {
    return (
      <div className="flex gap-2">
        <div className="h-9 w-28 rounded-lg bg-muted animate-pulse" />
        <div className="h-9 w-28 rounded-lg bg-muted animate-pulse" />
      </div>
    );
  }

  return (
    <div className="flex gap-2">
      <button
        onClick={onPdf}
        className={cn(
          'flex items-center gap-2 rounded-lg border border-red-200 bg-red-50',
          'px-3 py-2 text-xs font-semibold text-red-700',
          'hover:bg-red-100 transition-colors active:scale-95',
        )}
      >
        <FileDown className="h-3.5 w-3.5" />
        Export PDF
      </button>

      <button
        onClick={handleExcel}
        disabled={excelLoading}
        className={cn(
          'flex items-center gap-2 rounded-lg border border-green-200 bg-green-50',
          'px-3 py-2 text-xs font-semibold text-green-700',
          'hover:bg-green-100 transition-colors active:scale-95',
          'disabled:opacity-60 disabled:cursor-not-allowed',
        )}
      >
        {excelLoading ? (
          <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Downloading…</>
        ) : (
          <><FileSpreadsheet className="h-3.5 w-3.5" /> Export Excel</>
        )}
      </button>
    </div>
  );
}
