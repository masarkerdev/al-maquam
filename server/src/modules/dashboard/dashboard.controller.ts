import { asyncHandler } from '../../utils/asyncHandler';
import { ok } from '../../utils/apiResponse';
import { dashboardService } from './dashboard.service';

export const dashboardController = {
  admin: asyncHandler(async (_req, res) => ok(res, await dashboardService.admin())),
  member: asyncHandler(async (req, res) => ok(res, await dashboardService.member(req.user!.id))),
};
