import { asyncHandler }    from '../../utils/asyncHandler';
import { ok }              from '../../utils/apiResponse';
import { reportService }   from './report.service';
import { buildExcelReport, sendExcel } from '../../utils/excelBuilder';

const date = (v: unknown) => (v ? new Date(v as string) : undefined);
const int  = (v: unknown) => (v ? Number(v) : undefined);

// ── Existing summary endpoints ─────────────────────────────────────────────────

export const reportController = {
  financialSummary: asyncHandler(async (req, res) =>
    ok(res, await reportService.financialSummary(date(req.query.from), date(req.query.to)))),

  contributions: asyncHandler(async (req, res) =>
    ok(res, await reportService.contributions(int(req.query.year), int(req.query.month)))),

  donations: asyncHandler(async (req, res) =>
    ok(res, await reportService.donations(date(req.query.from), date(req.query.to)))),

  expenses: asyncHandler(async (req, res) =>
    ok(res, await reportService.expenses(date(req.query.from), date(req.query.to)))),

  defaulters: asyncHandler(async (_req, res) =>
    ok(res, await reportService.defaulters())),

  // ── Detail + export endpoints ────────────────────────────────────────────────

  memberWise: asyncHandler(async (req, res) => {
    const q = req.query as Record<string, string>;
    const data = await reportService.memberWiseReport({ status: q.status, q: q.q });

    if (q.format === 'excel') {
      const buf = await buildExcelReport({
        title:     'Member-Wise Contribution Report',
        subtitle:  `Total members: ${data.rows.length}`,
        sheetName: 'Members',
        columns: [
          { header: 'No.',            key: 'membershipNo', width: 14 },
          { header: 'Name',           key: 'fullName',     width: 28 },
          { header: 'Phone',          key: 'phone',        width: 16 },
          { header: 'Status',         key: 'status',       width: 14 },
          { header: 'Join Date',      key: 'joinDate',     width: 14 },
          { header: 'Months',         key: 'monthsElapsed', width: 10, align: 'center' },
          { header: 'Expected (BDT)', key: 'expectedTotal', width: 18, numFmt: '#,##0', align: 'right' },
          { header: 'Paid (BDT)',     key: 'totalPaid',    width: 18, numFmt: '#,##0', align: 'right' },
          { header: 'Outstanding',    key: 'outstanding',  width: 18, numFmt: '#,##0', align: 'right' },
          { header: 'Rate %',         key: 'collectionRate', width: 10, numFmt: '0"%"', align: 'center' },
        ],
        rows: data.rows,
        summaryRows: [
          { label: 'Total Expected',   value: data.totals.expectedTotal },
          { label: 'Total Paid',       value: data.totals.totalPaid },
          { label: 'Total Outstanding', value: data.totals.outstanding },
        ],
        generatedAt: data.generatedAt,
      });
      return sendExcel(res, buf, 'member-wise-report');
    }

    return ok(res, data);
  }),

  monthlyReport: asyncHandler(async (req, res) => {
    const q = req.query as Record<string, string>;
    const data = await reportService.monthlyReport(Number(q.year), Number(q.month));

    if (q.format === 'excel') {
      const buf = await buildExcelReport({
        title:     `Monthly Contribution Report — ${data.summary.period}`,
        subtitle:  `Collection rate: ${data.summary.collectionRate}%`,
        sheetName: 'Monthly',
        columns: [
          { header: 'Membership No', key: 'membershipNo', width: 16 },
          { header: 'Full Name',     key: 'fullName',     width: 28 },
          { header: 'Phone',         key: 'phone',        width: 16 },
          { header: 'Amount Due',    key: 'amountDue',    width: 16, numFmt: '#,##0', align: 'right' },
          { header: 'Amount Paid',   key: 'amountPaid',   width: 16, numFmt: '#,##0', align: 'right' },
          { header: 'Outstanding',   key: 'outstanding',  width: 16, numFmt: '#,##0', align: 'right' },
          { header: 'Status',        key: 'status',       width: 16, align: 'center' },
          { header: 'Paid On',       key: 'paidAt',       width: 14 },
          { header: 'Method',        key: 'paymentMethod', width: 12 },
          { header: 'Reference',     key: 'referenceNo',   width: 16 },
        ],
        rows: data.rows,
        summaryRows: [
          { label: 'Total Due',          value: data.summary.totalDue },
          { label: 'Total Collected',    value: data.summary.totalPaid },
          { label: 'Total Outstanding',  value: data.summary.outstanding },
          { label: 'Collection Rate',    value: `${data.summary.collectionRate}%` },
        ],
        generatedAt: data.generatedAt,
      });
      return sendExcel(res, buf, `monthly-report-${q.year}-${q.month}`);
    }

    return ok(res, data);
  }),

  yearlyReport: asyncHandler(async (req, res) => {
    const q    = req.query as Record<string, string>;
    const data = await reportService.yearlyReport(Number(q.year));

    if (q.format === 'excel') {
      const buf = await buildExcelReport({
        title:     `Yearly Contribution Report — ${q.year}`,
        subtitle:  `Collection rate: ${data.summary.collectionRate}%`,
        sheetName: 'Monthly Summary',
        columns: [
          { header: 'Month',           key: 'monthName',      width: 16 },
          { header: 'Members Billed',  key: 'count',          width: 16, align: 'center' },
          { header: 'Total Due',       key: 'due',            width: 18, numFmt: '#,##0', align: 'right' },
          { header: 'Total Paid',      key: 'paid',           width: 18, numFmt: '#,##0', align: 'right' },
          { header: 'Outstanding',     key: 'outstanding',    width: 18, numFmt: '#,##0', align: 'right' },
          { header: 'Collection %',    key: 'collectionRate', width: 14, numFmt: '0"%"', align: 'center' },
        ],
        rows: data.monthlyRows,
        summaryRows: [
          { label: 'Grand Total Due',  value: data.summary.totalDue },
          { label: 'Grand Total Paid', value: data.summary.totalPaid },
          { label: 'Outstanding',      value: data.summary.outstanding },
          { label: 'Collection Rate',  value: `${data.summary.collectionRate}%` },
        ],
        generatedAt: data.generatedAt,
      });
      return sendExcel(res, buf, `yearly-report-${q.year}`);
    }

    return ok(res, data);
  }),

  expenseReport: asyncHandler(async (req, res) => {
    const q    = req.query as Record<string, string>;
    const data = await reportService.expenseReport(
      q.from ? new Date(q.from) : undefined,
      q.to   ? new Date(q.to)   : undefined,
      q.category,
      q.status,
    );

    if (q.format === 'excel') {
      const buf = await buildExcelReport({
        title:     'Expense Report',
        subtitle:  `Grand total: ${data.grandTotal.toLocaleString()} BDT`,
        sheetName: 'Expenses',
        columns: [
          { header: 'Date',         key: 'expenseDate', width: 14 },
          { header: 'Category',     key: 'category',    width: 18 },
          { header: 'Title',        key: 'title',       width: 30 },
          { header: 'Amount (BDT)', key: 'amount',      width: 18, numFmt: '#,##0', align: 'right' },
          { header: 'Status',       key: 'status',      width: 14, align: 'center' },
          { header: 'Requested By', key: 'requestedBy', width: 20 },
          { header: 'Approved By',  key: 'approvedBy',  width: 20 },
          { header: 'Approved On',  key: 'approvedAt',  width: 14 },
        ],
        rows: data.rows,
        summaryRows: [
          { label: 'Grand Total', value: data.grandTotal },
        ],
        generatedAt: data.generatedAt,
      });
      return sendExcel(res, buf, 'expense-report');
    }

    return ok(res, data);
  }),

  dueReport: asyncHandler(async (req, res) => {
    const q    = req.query as Record<string, string>;
    const data = await reportService.dueReport(
      q.year  ? Number(q.year)  : undefined,
      q.month ? Number(q.month) : undefined,
    );

    if (q.format === 'excel') {
      const buf = await buildExcelReport({
        title:     `Due Report — As of ${data.asOf}`,
        subtitle:  `${data.rows.length} members with outstanding dues`,
        sheetName: 'Due Report',
        columns: [
          { header: 'No.',           key: 'membershipNo',  width: 14 },
          { header: 'Name',          key: 'fullName',      width: 28 },
          { header: 'Phone',         key: 'phone',         width: 16 },
          { header: 'Join Date',     key: 'joinDate',      width: 14 },
          { header: 'Months',        key: 'monthsElapsed', width: 10, align: 'center' },
          { header: 'Expected',      key: 'expectedTotal', width: 18, numFmt: '#,##0', align: 'right' },
          { header: 'Paid',          key: 'totalPaid',     width: 18, numFmt: '#,##0', align: 'right' },
          { header: 'Outstanding',   key: 'outstanding',   width: 18, numFmt: '#,##0', align: 'right' },
          { header: 'Rate %',        key: 'collectionRate', width: 10, numFmt: '0"%"', align: 'center' },
          { header: 'Unpaid Periods', key: 'unpaidPeriods', width: 40 },
        ],
        rows: data.rows,
        summaryRows: [
          { label: 'Total Expected',   value: data.totals.expectedTotal },
          { label: 'Total Paid',       value: data.totals.totalPaid },
          { label: 'Total Outstanding', value: data.totals.outstanding },
        ],
        generatedAt: data.generatedAt,
      });
      return sendExcel(res, buf, `due-report-${data.asOf.replace(/\s/g, '-')}`);
    }

    return ok(res, data);
  }),
};
