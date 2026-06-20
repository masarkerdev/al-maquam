import { asyncHandler } from '../../utils/asyncHandler';
import { ok } from '../../utils/apiResponse';
import { settingsService } from './settings.service';

export const settingsController = {
  get:    asyncHandler(async (_req, res) => ok(res, await settingsService.get())),
  update: asyncHandler(async (req, res)  => ok(res, await settingsService.update(req.body ?? {}))),
};
