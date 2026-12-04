/**
 * Generic sortable data table for all report pages.
 * Mobile: horizontal scroll (table keeps its columns, swipe sideways).
 */
import { useState, useMemo } from 'react';
import { ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface Column<T> {
  key:      keyof T & string;
  header:   string;
  align?:   'left' | 'center' | 'right';
  render?:  (val: unknown, row: T) => React.ReactNode;
  sortable?: boolean;
  width?:   string;
}

interface Props<T extends Record<string,unknown>> {
  columns:  Column<T>[];
  rows:     T[];
  loading?: boolean;
  emptyMsg?: string;
  stickyHeader?: boolean;
  rowKey?: (row: T) => string;
}

function SortIcon({ dir }: { dir: 'asc' | 'desc' | null }) {
  if (dir === 'asc')  return <ChevronUp   className="h-3 w-3" />;
  if (dir === 'desc') return <ChevronDown className="h-3 w-3" />;
  return <ChevronsUpDown className="h-3 w-3 opacity-40" />;
}

export function ReportTable<T extends Record<string,unknown>>({
  columns, rows, loading, emptyMsg = 'কোনো তথ্য নেই', stickyHeader, rowKey,
}: Props<T>) {
  const [sortKey, setSortKey]   = useState<string | null>(null);
  const [sortDir, setSortDir]   = useState<'asc' | 'desc'>('asc');

  const sorted = useMemo(() => {
    if (!sortKey) return rows;
    return [...rows].sort((a, b) => {
      const av = a[sortKey], bv = b[sortKey];
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av;
      }
      return sortDir === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
  }, [rows, sortKey, sortDir]);

  const toggleSort = (key: string) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  };

  if (loading) {
    return (
      <div className="overflow-x-auto scrollbar-thin rounded-xl border -webkit-overflow-scrolling-touch">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="bg-muted/40">
              {columns.map(c => (
                <th key={c.key} className="px-3 sm:px-4 py-3">
                  <div className="h-3.5 w-20 rounded bg-muted animate-pulse" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 8 }).map((_, i) => (
              <tr key={i} className="border-t">
                {columns.map(c => (
                  <td key={c.key} className="px-3 sm:px-4 py-3">
                    <div className="h-3 w-full rounded bg-muted animate-pulse"
                         style={{ animationDelay: `${i * 40}ms` }} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto scrollbar-thin rounded-xl border"
         style={{ WebkitOverflowScrolling: 'touch' }}>
      <table className="min-w-full text-sm">
        <thead className={cn(stickyHeader && 'sticky top-0 z-10')}>
          <tr className="bg-slate-800 text-white">
            {columns.map(c => (
              <th
                key={c.key}
                className={cn(
                  'px-3 sm:px-4 py-3 font-semibold text-xs uppercase tracking-wide whitespace-nowrap',
                  c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : 'text-left',
                  c.sortable !== false && 'cursor-pointer hover:bg-slate-700 select-none',
                  c.width,
                )}
                onClick={() => c.sortable !== false && toggleSort(c.key)}
              >
                <div className={cn('flex items-center gap-1',
                  c.align === 'right' ? 'justify-end' : c.align === 'center' ? 'justify-center' : '')}>
                  {c.header}
                  {c.sortable !== false && (
                    <SortIcon dir={sortKey === c.key ? sortDir : null} />
                  )}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-12 text-center text-muted-foreground">
                {emptyMsg}
              </td>
            </tr>
          ) : sorted.map((row, ri) => (
            <tr
              key={rowKey ? rowKey(row) : ri}
              className={cn('border-t transition-colors hover:bg-muted/30',
                ri % 2 === 0 ? 'bg-background' : 'bg-slate-50/50')}
            >
              {columns.map(c => (
                <td
                  key={c.key}
                  className={cn('px-3 sm:px-4 py-2.5 text-xs whitespace-nowrap',
                    c.align === 'right' ? 'text-right tabular-nums' :
                    c.align === 'center' ? 'text-center' : 'text-left')}
                >
                  {c.render ? c.render(row[c.key], row) : String(row[c.key] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
