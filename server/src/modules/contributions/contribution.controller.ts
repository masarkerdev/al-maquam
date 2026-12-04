/**
 * Contribution controllers — thin HTTP layer.
 * All business logic lives in contribution.service.ts.
 */

import { RoleName }    from '@prisma/client';
import { asyncHandler } from '../../utils/asyncHandler';
import { ok, created, noContent } from '../../utils/apiResponse';
import { memberService }       from '../members/member.service';
import { contributionService } from './contribution.service';

export const contributionController = {

  // ────────────────────────── Bulk generate for a month ──────────────────────

  /**
   * POST /contributions/generate
   * Creates one 5 000 BDT MONTHLY row for every eligible active member.
   * Idempotent — existing records are silently skipped.
   */
  generate: asyncHandler(async (req, res) => {
    const result = await contributionService.generate(req.body, req.user!.id);
    return created(
      res,
      result,
      `Generated ${result.created} contribution(s) — ${result.skipped} already existed`,
    );
  }),

  // ──────────────────── Bulk generate a SPECIAL collection ────────────────────

  /**
   * POST /contributions/generate-special
   * Creates one SPECIAL row (per-head amount + title) for every active member.
   * Idempotent per (member, year, month, title).
   */
  generateSpecial: asyncHandler(async (req, res) => {
    const result = await contributionService.generateSpecial(req.body, req.user!.id);
    return created(
      res,
      result,
      `"${result.title}" — ${result.created}টি তৈরি, ${result.skipped}টি আগে থেকেই ছিল`,
    );
  }),

  // ───────────────────── Special collections (grouped) ───────────────────────

  /**
   * GET /contributions/special-collections?year=&month=
   * All SPECIAL contributions grouped by collection, with progress totals.
   */
  specialCollections: asyncHandler(async (req, res) => {
    const q = req.query as Record<string, string | undefined>;
    const result = await contributionService.specialCollections(
      q.year  ? Number(q.year)  : undefined,
      q.month ? Number(q.month) : undefined,
    );
    return ok(res, result);
  }),

  // ──────────────────────────── Add single contribution ──────────────────────

  /**
   * POST /contributions
   * Add one contribution for a specific member + period.
   */
  add: asyncHandler(async (req, res) => {
    const contribution = await contributionService.add(req.body, req.user!.id);
    return created(res, contribution, 'Contribution added');
  }),

  // ─────────────────────────────────── List ──────────────────────────────────

  /**
   * GET /contributions?year=&month=&status=&type=&title=&memberId=&unpaid=&page=&limit=
   */
  list: asyncHandler(async (req, res) => {
    const { items, meta } = await contributionService.list(req.query);
    return ok(res, items, 'OK', meta);
  }),

  // ──────────────────────────── Monthly report ───────────────────────────────

  /**
   * GET /contributions/monthly-report?year=&month=
   * Full per-member breakdown + summary for one calendar month.
   */
  monthlyReport: asyncHandler(async (req, res) => {
    const year  = Number(req.query.year);
    const month = Number(req.query.month);
    const report = await contributionService.monthlyReport(year, month);
    return ok(res, report);
  }),

  // ────────────────────────────── Due summary ────────────────────────────────

  /**
   * GET /contributions/due-summary?upToYear=&upToMonth=&status=
   * Cumulative expected vs. paid for all active members.
   * status filter: OVERDUE | PARTIAL | CLEAR
   */
  dueSummary: asyncHandler(async (req, res) => {
    const q = req.query as Record<string, string | undefined>;
    const result = await contributionService.dueSummary(
      q.upToYear  ? Number(q.upToYear)  : undefined,
      q.upToMonth ? Number(q.upToMonth) : undefined,
      q.status    as 'OVERDUE' | 'PARTIAL' | 'CLEAR' | undefined,
    );
    return ok(res, result);
  }),

  // ─────────────────────────────── Defaulters ────────────────────────────────

  /**
   * GET /contributions/defaulters?year=&month=
   * Members with PENDING or PARTIAL contributions, with outstanding amounts.
   */
  defaulters: asyncHandler(async (req, res) => {
    const q = req.query as Record<string, string | undefined>;
    const items = await contributionService.defaulters(
      q.year  ? Number(q.year)  : undefined,
      q.month ? Number(q.month) : undefined,
    );
    return ok(res, items);
  }),

  // ──────────────────────── Individual member due ────────────────────────────

  /**
   * GET /contributions/member/:memberId/due?upToYear=&upToMonth=
   * Full due breakdown for one member: expected, paid, outstanding, unpaid list.
   * MEMBER role: own profile only.
   */
  memberDue: asyncHandler(async (req, res) => {
    await memberService.assertAccess(req.user!, req.params.memberId);
    const q = req.query as Record<string, string | undefined>;
    const result = await contributionService.memberDue(
      req.params.memberId,
      q.upToYear  ? Number(q.upToYear)  : undefined,
      q.upToMonth ? Number(q.upToMonth) : undefined,
    );
    return ok(res, result);
  }),

  // ─────────────────────────────── Get by ID ────────────────────────────────

  /**
   * GET /contributions/:id
   * MEMBER role: enforces ownership (may only see their own contributions).
   */
  getById: asyncHandler(async (req, res) => {
    const c = await contributionService.getById(req.params.id);
    if (req.user!.role === RoleName.MEMBER) {
      await memberService.assertAccess(req.user!, c.member.id);
    }
    return ok(res, c);
  }),

  // ─────────────────────────────── Pay ─────────────────────────────────────

  /**
   * POST /contributions/:id/pay
   * Accumulate a payment. Status auto-derived: PARTIAL → PAID.
   * Overpayments are capped at amountDue.
   */
  pay: asyncHandler(async (req, res) => {
    const result = await contributionService.pay(req.params.id, req.body, req.user!.id);
    const msg = result.surplus > 0
      ? `Payment recorded — note: ${result.surplus} BDT surplus (capped at amount due)`
      : 'Payment recorded';
    return ok(res, result, msg);
  }),

  // ─────────────────────────────── Update ──────────────────────────────────

  /**
   * PATCH /contributions/:id
   * Admin correction of any contribution field. Status is re-derived.
   */
  update: asyncHandler(async (req, res) => {
    const c = await contributionService.update(req.params.id, req.body);
    return ok(res, c, 'Contribution updated');
  }),

  // ──────────────────────────────── Waive ──────────────────────────────────

  /**
   * POST /contributions/:id/waive
   * Mark as WAIVED with an optional reason. Irreversible — creates audit trail.
   */
  waive: asyncHandler(async (req, res) => {
    const c = await contributionService.waive(
      req.params.id,
      req.body?.reason as string | undefined,
      req.user!.id,
    );
    return ok(res, c, 'Contribution waived');
  }),

  // ─────────────────────────────── Delete ──────────────────────────────────

  /**
   * DELETE /contributions/:id
   * Hard-delete. Blocked if status = PAID. SUPER_ADMIN only.
   */
  remove: asyncHandler(async (req, res) => {
    await contributionService.remove(req.params.id, req.user!.id);
    return noContent(res, 'Contribution deleted');
  }),

  submitPayment: asyncHandler(async (req, res) => {
    const data = await contributionService.submitPayment(
      req.params.id,
      req.body,
      req.user!.id,
    );
    ok(res, data, 'Payment submitted. Pending admin verification.');
  }),

  /**
   * POST /contributions/:id/reject-payment
   * Reject a member-submitted payment claim with an optional reason.
   */
  rejectPayment: asyncHandler(async (req, res) => {
    const data = await contributionService.rejectSubmission(
      req.params.id,
      req.body?.reason as string | undefined,
      req.user!.id,
    );
    return ok(res, data, 'Payment request rejected');
  }),
};
