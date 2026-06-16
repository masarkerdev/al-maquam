import { AppError } from '../../utils/AppError';
import { prisma } from '../../config/prisma';
/**
 * Expense controllers — thin HTTP layer.
 * All business logic lives in expense.service.ts.
 */

import { asyncHandler } from '../../utils/asyncHandler';
import { ok, created, noContent } from '../../utils/apiResponse';
import { expenseService } from './expense.service';

export const expenseController = {

  // ─────────────────────────── Category catalogue ───────────────────────────

  /**
   * GET /expenses/categories
   * Returns all categories with label, description, color, and icon.
   */
  categories: asyncHandler(async (_req, res) => {
    return ok(res, expenseService.categories(), 'Expense categories');
  }),

  // ──────────────────────────── Stats overview ──────────────────────────────

  /**
   * GET /expenses/stats
   * Foundation-wide totals: by status, by category, this-month vs. last-month.
   */
  stats: asyncHandler(async (_req, res) => {
    const data = await expenseService.stats();
    return ok(res, data);
  }),

  // ──────────────────────────── Monthly report ──────────────────────────────

  /**
   * GET /expenses/monthly-report?year=&month=
   * Per-category and per-status breakdown for one calendar month.
   * Includes the full expense list with requester/approver details.
   */
  monthlyReport: asyncHandler(async (req, res) => {
    const year  = Number(req.query.year);
    const month = Number(req.query.month);
    const report = await expenseService.monthlyReport(year, month);
    return ok(res, report);
  }),

  // ──────────────────────────── Yearly report ───────────────────────────────

  /**
   * GET /expenses/yearly-report?year=&approvedOnly=
   * Annual summary: month-by-month trend + category breakdown + top 10 expenses.
   * approvedOnly=true (default) counts only APPROVED and PAID expenses.
   */
  yearlyReport: asyncHandler(async (req, res) => {
    const year         = Number(req.query.year);
    const approvedOnly = req.query.approvedOnly !== 'false';
    const report = await expenseService.yearlyReport(year, approvedOnly);
    return ok(res, report);
  }),

  // ────────────────────────────────── List ─────────────────────────────────

  /**
   * GET /expenses
   * Paginated list with full-text search, date range, amount range,
   * category/status filters, and flexible sorting.
   */
  list: asyncHandler(async (req, res) => {
    const { items, meta } = await expenseService.list(req.query as never);
    return ok(res, items, 'OK', meta);
  }),

  // ──────────────────────────────── Get one ────────────────────────────────

  /**
   * GET /expenses/:id
   * Full expense record including requester/approver info and category metadata.
   */
  getById: asyncHandler(async (req, res) => {
    const e = await expenseService.getById(req.params.id);
    return ok(res, e);
  }),

  // ──────────────────────────────── Create ─────────────────────────────────

  /**
   * POST /expenses
   * Submit an expense request (status = PENDING).
   * Requires a separate approval from a different user before payment.
   */
  create: asyncHandler(async (req, res) => {
    const e = await expenseService.create(req.body, req.user!.id);
    return created(res, e, 'Expense request submitted');
  }),

  // ──────────────────────────────── Update ─────────────────────────────────

  /**
   * PATCH /expenses/:id
   * Edit a PENDING expense. Rejected once approved or paid.
   */
  update: asyncHandler(async (req, res) => {
    const e = await expenseService.update(req.params.id, req.body, req.user!.id);
    return ok(res, e, 'Expense updated');
  }),

  // ──────────────────────────────── Approve ────────────────────────────────

  /**
   * POST /expenses/:id/approve
   * Approve a PENDING expense (ACCOUNTANT / SUPER_ADMIN).
   * Cannot approve your own request.
   */
  approve: asyncHandler(async (req, res) => {
    const e = await expenseService.approve(req.params.id, req.user!.id);
    return ok(res, e, 'Expense approved');
  }),

  // ──────────────────────────────── Reject ─────────────────────────────────

  /**
   * POST /expenses/:id/reject
   * Reject with an optional reason.
   */
  reject: asyncHandler(async (req, res) => {
    const e = await expenseService.reject(
      req.params.id,
      req.user!.id,
      (req.body as { reason?: string }).reason,
    );
    return ok(res, e, 'Expense rejected');
  }),

  // ────────────────────────────── Mark paid ────────────────────────────────

  /**
   * POST /expenses/:id/mark-paid
   * Advance APPROVED → PAID after physical disbursement.
   * Body: { paidAt?: Date, note?: string }
   */
  markPaid: asyncHandler(async (req, res) => {
    const { paidAt, note } = req.body as { paidAt?: Date; note?: string };
    const e = await expenseService.markPaid(
      req.params.id,
      req.user!.id,
      paidAt,
      note,
    );
    return ok(res, e, 'Expense marked as paid');
  }),

  // ──────────────────────────────── Delete ─────────────────────────────────

  /**
   * DELETE /expenses/:id
   * Hard-delete (SUPER_ADMIN only). Blocked if status = PAID.
   */
  remove: asyncHandler(async (req, res) => {
    await expenseService.remove(req.params.id, req.user!.id);
    return noContent(res, 'Expense deleted');
  }),

  deleteExpense: asyncHandler(async (req, res) => {
    const expense = await prisma.expense.findUnique({ where: { id: req.params.id } });
    if (!expense) throw new AppError(404, 'Expense not found', 'NOT_FOUND');
    if (!['PENDING', 'REJECTED'].includes(expense.status)) {
      throw new AppError(400, 'Only PENDING or REJECTED expenses can be deleted', 'BAD_REQUEST');
    }
    await prisma.expense.delete({ where: { id: req.params.id } });
    ok(res, null, 'Expense deleted successfully');
  }),
};
