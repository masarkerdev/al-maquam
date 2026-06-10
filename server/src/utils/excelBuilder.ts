/**
 * Reusable Excel workbook builder for Al Maqam Foundation reports.
 * Uses ExcelJS for proper formatting, column types, and styling.
 */
import ExcelJS from 'exceljs';

export interface ExcelColumn {
  header:  string;
  key:     string;
  width?:  number;
  numFmt?: string;   // e.g. '#,##0.00'
  align?:  ExcelJS.Alignment['horizontal'];
  bold?:   boolean;
}

export interface SummaryRow {
  label: string;
  value: string | number;
}

export interface ExcelReportOptions {
  title:       string;
  subtitle?:   string;
  sheetName:   string;
  columns:     ExcelColumn[];
  rows:        Record<string, unknown>[];
  summaryRows?: SummaryRow[];
  generatedAt?: Date;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function colLetter(n: number): string {
  let s = '';
  for (let r = n; r > 0; r = Math.floor((r - 1) / 26)) {
    s = String.fromCharCode(65 + ((r - 1) % 26)) + s;
  }
  return s;
}

// ── Brand colours ─────────────────────────────────────────────────────────────
const C_HEADER_BG  = 'FF1E293B'; // slate-800
const C_HEADER_FG  = 'FFFFFFFF'; // white
const C_COL_BG     = 'FF1D4ED8'; // blue-700
const C_COL_FG     = 'FFFFFFFF';
const C_ROW_EVEN   = 'FFF8FAFC'; // slate-50
const C_TOTAL_BG   = 'FFEFF6FF'; // blue-50
const C_TOTAL_FG   = 'FF1D4ED8'; // blue-700
const C_BORDER     = 'FFE2E8F0'; // slate-200

// ── Main builder ──────────────────────────────────────────────────────────────

export async function buildExcelReport(opts: ExcelReportOptions): Promise<ExcelJS.Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator  = 'Al Maqam Foundation';
  wb.created  = opts.generatedAt ?? new Date();
  wb.modified = new Date();

  const ws   = wb.addWorksheet(opts.sheetName, { pageSetup: { fitToPage: true, fitToWidth: 1 } });
  const nCol = opts.columns.length;
  const lastCol = colLetter(nCol);
  let rowCursor = 1;

  // ── Foundation header banner ───────────────────────────────────────────────
  ws.mergeCells(`A${rowCursor}:${lastCol}${rowCursor}`);
  const banner = ws.getCell(`A${rowCursor}`);
  banner.value = 'Al Maqam Foundation Management System';
  banner.font  = { bold: true, size: 12, color: { argb: C_HEADER_FG } };
  banner.fill  = { type: 'pattern', pattern: 'solid', fgColor: { argb: C_HEADER_BG } };
  banner.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(rowCursor).height = 24;
  rowCursor++;

  // ── Report title ───────────────────────────────────────────────────────────
  ws.mergeCells(`A${rowCursor}:${lastCol}${rowCursor}`);
  const titleCell = ws.getCell(`A${rowCursor}`);
  titleCell.value = opts.title;
  titleCell.font  = { bold: true, size: 14, color: { argb: 'FF0F172A' } };
  titleCell.fill  = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(rowCursor).height = 28;
  rowCursor++;

  // ── Subtitle / date ────────────────────────────────────────────────────────
  const sub = [
    opts.subtitle,
    `Generated: ${(opts.generatedAt ?? new Date()).toLocaleDateString('en-BD', {
      year: 'numeric', month: 'long', day: 'numeric',
    })}`,
  ].filter(Boolean).join('   |   ');

  ws.mergeCells(`A${rowCursor}:${lastCol}${rowCursor}`);
  const subCell = ws.getCell(`A${rowCursor}`);
  subCell.value     = sub;
  subCell.font      = { italic: true, size: 10, color: { argb: 'FF64748B' } };
  subCell.alignment = { horizontal: 'center' };
  ws.getRow(rowCursor).height = 18;
  rowCursor++;

  ws.addRow([]); // spacer
  rowCursor++;

  // ── Column headers ─────────────────────────────────────────────────────────
  const hRow = ws.addRow(opts.columns.map(c => c.header));
  hRow.height = 22;
  hRow.eachCell((cell, ci) => {
    cell.font      = { bold: true, size: 11, color: { argb: C_COL_FG } };
    cell.fill      = { type: 'pattern', pattern: 'solid', fgColor: { argb: C_COL_BG } };
    cell.alignment = { horizontal: opts.columns[ci - 1]?.align ?? 'left', vertical: 'middle' };
    cell.border    = {
      bottom: { style: 'medium', color: { argb: 'FF1E40AF' } },
    };
  });
  rowCursor++;

  // ── Data rows ──────────────────────────────────────────────────────────────
  opts.rows.forEach((row, ri) => {
    const dr = ws.addRow(opts.columns.map(c => row[c.key]));
    dr.height = 18;
    dr.eachCell((cell, ci) => {
      const col = opts.columns[ci - 1];
      if (col?.numFmt) cell.numFmt = col.numFmt;
      if (col?.align)  cell.alignment = { horizontal: col.align };
      if (col?.bold)   cell.font = { bold: true };
      if (ri % 2 === 0) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C_ROW_EVEN } };
      }
      cell.border = {
        bottom: { style: 'hair', color: { argb: C_BORDER } },
      };
    });
    rowCursor++;
  });

  // ── Summary rows ───────────────────────────────────────────────────────────
  if (opts.summaryRows?.length) {
    ws.addRow([]); // spacer
    rowCursor++;

    opts.summaryRows.forEach(s => {
      const sr = ws.addRow([s.label, ...Array(nCol - 2).fill(null), s.value]);
      sr.height = 20;
      sr.getCell(1).font = { bold: true, color: { argb: C_TOTAL_FG } };
      sr.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C_TOTAL_BG } };
      sr.getCell(nCol).font  = { bold: true, color: { argb: C_TOTAL_FG } };
      sr.getCell(nCol).fill  = { type: 'pattern', pattern: 'solid', fgColor: { argb: C_TOTAL_BG } };
      if (typeof s.value === 'number') sr.getCell(nCol).numFmt = '#,##0.00';
    });
  }

  // ── Column widths ──────────────────────────────────────────────────────────
  ws.columns = opts.columns.map(c => ({
    key:   c.key,
    width: c.width ?? 18,
  }));

  // ── Freeze top rows ───────────────────────────────────────────────────────
  ws.views = [{ state: 'frozen', xSplit: 0, ySplit: 5 }];

  return wb.xlsx.writeBuffer() as Promise<ExcelJS.Buffer>;
}

/** Send the buffer as a downloadable XLSX file. */
export function sendExcel(
  res: import('express').Response,
  buffer: ExcelJS.Buffer,
  filename: string,
) {
  res.setHeader('Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}.xlsx"`);
  const buf = Buffer.from(buffer as ArrayBuffer);
  res.setHeader('Content-Length', buf.byteLength);
  res.end(buf, 'binary');
}
