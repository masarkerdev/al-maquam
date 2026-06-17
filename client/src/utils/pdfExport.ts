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

// ── Payment Receipt ──────────────────────────────────────────────────────────

export interface ReceiptData {
  receiptNo:     string;
  date:          string;
  memberName:    string;
  membershipNo:  string;
  period:        string;
  amount:        number;
  paymentMethod: string;
  referenceNo?:  string;
  note?:         string;
}

export function generateReceipt(data: ReceiptData): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a5' });
  const W = doc.internal.pageSize.getWidth();

  // ── Header ──
  doc.setFillColor(...C_HEADER);
  doc.rect(0, 0, W, 35, 'F');

  doc.setTextColor(...C_WHITE);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('AL MAQAM FOUNDATION', W / 2, 13, { align: 'center' });

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('Olua, Brahmanpara, Cumilla', W / 2, 20, { align: 'center' });
  doc.text('manobatar sebay niyojit', W / 2, 26, { align: 'center' });

  // Receipt badge
  doc.setFillColor(...C_BLUE);
  doc.roundedRect(W/2 - 20, 29, 40, 8, 2, 2, 'F');
  doc.setTextColor(...C_WHITE);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('PAYMENT RECEIPT', W / 2, 34.5, { align: 'center' });

  // ── Receipt Info ──
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');

  const col1 = 15;
  const col2 = W - 15;

  doc.text(`Receipt No: #${data.receiptNo}`, col1, 46);
  doc.text(`Date: ${data.date}`, col2, 46, { align: 'right' });

  // Divider
  doc.setDrawColor(226, 232, 240);
  doc.line(15, 49, W - 15, 49);

  // ── Member Info ──
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(15, 52, W - 30, 28, 2, 2, 'F');

  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(100, 116, 139);
  doc.text('MEMBER INFORMATION', 20, 59);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(10);
  doc.text(data.memberName, 20, 66);

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Membership No: ${data.membershipNo}`, 20, 72);

  // ── Payment Details ──
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(100, 116, 139);
  doc.text('PAYMENT DETAILS', 15, 90);

  const rows: [string, string][] = [
    ['Period', data.period],
    ['Payment Method', data.paymentMethod],
    ['Reference No', data.referenceNo ?? '—'],
  ];

  if (data.note) rows.push(['Note', data.note]);

  let y = 96;
  doc.setFont('helvetica', 'normal');
  rows.forEach(([label, value]) => {
    doc.setTextColor(100, 116, 139);
    doc.text(label, 15, y);
    doc.setTextColor(30, 41, 59);
    doc.text(value, W - 15, y, { align: 'right' });
    doc.setDrawColor(241, 245, 249);
    doc.line(15, y + 2, W - 15, y + 2);
    y += 9;
  });

  // ── Amount Box ──
  doc.setFillColor(...C_BLUE);
  doc.roundedRect(15, y + 4, W - 30, 18, 3, 3, 'F');

  doc.setTextColor(...C_WHITE);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('Amount Paid', W / 2, y + 11, { align: 'center' });

  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(`BDT ${data.amount.toLocaleString()}`, W / 2, y + 19, { align: 'center' });

  // ── Status ──
  y += 30;
  doc.setFillColor(209, 250, 229);
  doc.roundedRect(W/2 - 18, y, 36, 8, 2, 2, 'F');
  doc.setTextColor(6, 95, 70);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('✓ PAYMENT CONFIRMED', W / 2, y + 5.5, { align: 'center' });

  // ── Footer ──
  y += 16;
  doc.setDrawColor(226, 232, 240);
  doc.line(15, y, W - 15, y);

  y += 6;
  doc.setTextColor(100, 116, 139);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.text('This is a computer generated receipt.', W / 2, y, { align: 'center' });
  doc.text('Al Maqam Foundation · almaquam.foundation26@gmail.com', W / 2, y + 5, { align: 'center' });

  doc.save(`receipt-${data.receiptNo}.pdf`);
}
