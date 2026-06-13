/**
 * Client-side PDF export using jsPDF + jspdf-autotable.
 * Generated in the browser — no server round-trip needed.
 */
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatCurrency } from '@/lib/utils';

const C_HEADER: [number,number,number] = [30, 41, 59];   // slate-800
const C_WHITE:  [number,number,number] = [255,255,255];
const C_BLUE:   [number,number,number] = [29, 78, 216];   // blue-700
const C_EVEN:   [number,number,number] = [248,250,252];   // slate-50
const C_FOOT_B: [number,number,number] = [239,246,255];   // blue-50
const C_FOOT_T: [number,number,number] = [29, 78, 216];
const C_MUTED:  [number,number,number] = [100,116,139];   // slate-500

export interface PdfColumn {
  header:    string;
  dataKey:   string;
  width?:    number;
  align?:    'left' | 'center' | 'right';
  currency?: boolean;
}

export interface PdfSummaryRow { label: string; value: string | number; }

export interface PdfExportOptions {
  title:        string;
  subtitle?:    string;
  columns:      PdfColumn[];
  rows:         Record<string, unknown>[];
  summaryRows?: PdfSummaryRow[];
  filename:     string;
  landscape?:   boolean;
}

export function exportToPdf(opts: PdfExportOptions) {
  const doc  = new jsPDF({ orientation: opts.landscape ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
  const pw   = doc.internal.pageSize.getWidth();
  const mg   = 14;
  let   y    = mg;

  // Header banner
  doc.setFillColor(...C_HEADER);
  doc.rect(0, 0, pw, 16, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...C_WHITE);
  doc.text('Al Maqam Foundation Management System', pw / 2, 10, { align: 'center' });
  y = 22;

  // Title
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text(opts.title, pw / 2, y, { align: 'center' });
  y += 7;

  // Subtitle + date
  const sub = [opts.subtitle,
    `Generated: ${new Date().toLocaleDateString('en-BD', { year:'numeric', month:'long', day:'numeric' })}`
  ].filter(Boolean).join('  |  ');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...C_MUTED);
  doc.text(sub, pw / 2, y, { align: 'center' });
  y += 8;

  // Format rows
  const bodyRows = opts.rows.map(row => {
    const out: Record<string, unknown> = {};
    for (const col of opts.columns) {
      const v = row[col.dataKey];
      out[col.dataKey] = (col.currency && typeof v === 'number') ? formatCurrency(v) : v ?? '';
    }
    return out;
  });

  autoTable(doc, {
    startY: y,
    margin: { left: mg, right: mg },
    columns: opts.columns.map(c => ({ header: c.header, dataKey: c.dataKey })),
    body: bodyRows,
    styles: { fontSize: 8.5, cellPadding: 2.5, overflow: 'linebreak' },
    headStyles: { fillColor: C_BLUE, textColor: C_WHITE, fontStyle: 'bold', halign: 'center', fontSize: 9 },
    alternateRowStyles: { fillColor: C_EVEN },
    didParseCell: (data) => {
      const col = opts.columns[data.column.index];
      if (data.section === 'body' && (col?.align === 'right' || col?.currency)) {
        data.cell.styles.halign = 'right';
      }
    },
  });

  // Summary rows
  if (opts.summaryRows?.length) {
    const fy = ((doc as unknown) as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
    opts.summaryRows.forEach((s, i) => {
      const yy = fy + i * 7;
      doc.setFillColor(...C_FOOT_B);
      doc.rect(mg, yy - 4, pw - mg * 2, 6, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...C_FOOT_T);
      doc.text(s.label, mg + 2, yy);
      const val = typeof s.value === 'number' ? formatCurrency(s.value) : String(s.value);
      doc.text(val, pw - mg - 2, yy, { align: 'right' });
    });
  }

  // Page numbers
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...C_MUTED);
    doc.text(`Page ${i} of ${total}`, pw - mg, doc.internal.pageSize.getHeight() - 8, { align: 'right' });
    doc.text('Al Maqam Foundation', mg, doc.internal.pageSize.getHeight() - 8);
  }

  doc.save(`${opts.filename}.pdf`);
}
