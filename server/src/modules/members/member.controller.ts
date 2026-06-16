/**
 * Member controllers — thin HTTP layer over member.service.
 */

import { RoleName } from '@prisma/client';
import { asyncHandler } from '../../utils/asyncHandler';
import { ok, created, noContent } from '../../utils/apiResponse';
import { AppError } from '../../utils/AppError';
import { memberService } from './member.service';

export const memberController = {

  // ─────────────────────────── Global stats ─────────────────────────────────
  /**
   * GET /members/stats
   * Foundation-wide breakdown: total, by status, account link, photo upload.
   */
  globalStats: asyncHandler(async (_req, res) => {
    const stats = await memberService.globalStats();
    return ok(res, stats);
  }),

  // ─────────────────────────────────────── List ─────────────────────────────
  /**
   * GET /members?q=&status=&from=&to=&sortBy=&sortOrder=&page=&limit=
   * Staff only. Supports full-text search, filter, sort, pagination.
   */
  list: asyncHandler(async (req, res) => {
    const query = { ...req.query as Record<string, unknown> };
    // ACCOUNTANT cannot see deleted members
    if (req.user!.role === RoleName.ACCOUNTANT) delete query.deleted;
    const result = await memberService.list(query);
    return ok(res, result.items, 'OK', result.meta);
  }),

  // ─────────────────────────── Autocomplete search ──────────────────────────
  /**
   * GET /members/search?q=&limit=
   * Slim results for dropdowns / form autocomplete.
   */
  search: asyncHandler(async (req, res) => {
    const { q, limit } = req.query as { q: string; limit?: string };
    const results = await memberService.search(q, limit ? Number(limit) : 10);
    return ok(res, results);
  }),

  // ──────────────────────── Next membership number ───────────────────────────
  /**
   * GET /members/next-no?prefix=AMF
   * Returns the next auto-incremented membership number for the given prefix.
   */
  nextMembershipNo: asyncHandler(async (req, res) => {
    const prefix = (req.query.prefix as string | undefined) ?? 'AMF';
    const no = await memberService.nextMembershipNo(prefix.toUpperCase());
    return ok(res, { membershipNo: no });
  }),

  // ────────────────────────────── Get by ID ─────────────────────────────────
  /**
   * GET /members/:id
   * Card-level view (no contribution history).
   * MEMBER role: own profile only (assertAccess enforces this).
   */
  getById: asyncHandler(async (req, res) => {
    await memberService.assertAccess(req.user!, req.params.id);
    const member = await memberService.getById(req.params.id);
    return ok(res, member);
  }),

  // ──────────────────────────── Full profile ────────────────────────────────
  /**
   * GET /members/:id/profile
   * Includes linked account info + last 24 contributions + relation counts.
   */
  getProfile: asyncHandler(async (req, res) => {
    await memberService.assertAccess(req.user!, req.params.id);
    const profile = await memberService.getProfile(req.params.id);
    return ok(res, profile);
  }),

  // ──────────────────────────── Member stats ────────────────────────────────
  /**
   * GET /members/:id/stats
   * Lifetime contribution + donation statistics for one member.
   */
  getStats: asyncHandler(async (req, res) => {
    await memberService.assertAccess(req.user!, req.params.id);
    const stats = await memberService.getStats(req.params.id);
    return ok(res, stats);
  }),

  // ─────────────────────────── Contributions ────────────────────────────────
  /**
   * GET /members/:id/contributions?page=&limit=&year=
   */
  getContributions: asyncHandler(async (req, res) => {
    await memberService.assertAccess(req.user!, req.params.id);
    const result = await memberService.listContributions(req.params.id, req.query);
    return ok(res, result.items, 'OK', result.meta);
  }),

  // ─────────────────────────────── Create ──────────────────────────────────
  /**
   * POST /members
   * Creates a member profile.
   * Optional: set createAccount=true + accountEmail + accountPassword to
   * create a portal login at the same time (wrapped in a DB transaction).
   */
  create: asyncHandler(async (req, res) => {
    const member = await memberService.create(req.body);
    return created(res, member, 'Member created');
  }),

  // ─────────────────────────────── Update ──────────────────────────────────
  /**
   * PATCH /members/:id
   * Partial field update. Admin only.
   */
  update: asyncHandler(async (req, res) => {
    const member = await memberService.update(req.params.id, req.body);
    return ok(res, member, 'Member updated');
  }),

  // ──────────────────────────── Change status ───────────────────────────────
  /**
   * PATCH /members/:id/status
   * Isolated status change (ACTIVE / INACTIVE / SUSPENDED).
   */
  changeStatus: asyncHandler(async (req, res) => {
    const member = await memberService.changeStatus(req.params.id, req.body.status);
    return ok(res, member, `Status set to ${req.body.status}`);
  }),

  // ─────────────────────────── Soft delete ──────────────────────────────────
  /**
   * DELETE /members/:id
   * Blocked if member has unpaid contributions.
   */
  remove: asyncHandler(async (req, res) => {
    await memberService.softDelete(req.params.id);
    return noContent(res, 'Member deleted');
  }),

  // ─────────────────────────────── Restore ─────────────────────────────────
  /**
   * POST /members/:id/restore
   * Un-deletes a soft-deleted member and resets status to ACTIVE.
   */
  restore: asyncHandler(async (req, res) => {
    const member = await memberService.restore(req.params.id);
    return ok(res, member, 'Member restored');
  }),

  // ─────────────────────────── Upload photo ────────────────────────────────
  /**
   * POST /members/:id/photo   (multipart/form-data, field name = "photo")
   * multer saves the file to temp/; sharp resizes to 400×400 JPEG; old
   * photo file is deleted from disk.
   */
  uploadPhoto: asyncHandler(async (req, res) => {
    if (!req.file) throw AppError.badRequest('No image file received');
    await memberService.assertAccess(req.user!, req.params.id);
    const result = await memberService.uploadPhoto(req.params.id, req.file.path);
    return ok(res, result, 'Photo uploaded');
  }),

  // ─────────────────────────── Delete photo ────────────────────────────────
  /**
   * DELETE /members/:id/photo
   * Removes the file from disk and clears DB photoUrl.
   */
  deletePhoto: asyncHandler(async (req, res) => {
    await memberService.assertAccess(req.user!, req.params.id);
    const member = await memberService.deletePhoto(req.params.id);
    return ok(res, member, 'Photo removed');
  }),

  approve: asyncHandler(async (req, res) => {
    const data = await memberService.approve(req.params.id);
    ok(res, data, data.message);
  }),

  deleteMember: asyncHandler(async (req, res) => {
    const hard = req.query.hard === 'true';
    const data = await memberService.deleteMember(req.params.id, hard);
    ok(res, data, data.message);
  }),
};
