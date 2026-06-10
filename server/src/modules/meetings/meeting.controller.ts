import { asyncHandler } from '../../utils/asyncHandler';
import { ok, created, noContent } from '../../utils/apiResponse';
import { meetingService } from './meeting.service';

export const meetingController = {
  list: asyncHandler(async (req, res) => {
    const { items, meta } = await meetingService.list(req.query);
    return ok(res, items, 'OK', meta);
  }),
  getById: asyncHandler(async (req, res) => ok(res, await meetingService.getById(req.params.id))),
  create: asyncHandler(async (req, res) => {
    const m = await meetingService.create(req.body, req.user!.id);
    return created(res, m, 'Meeting scheduled');
  }),
  update: asyncHandler(async (req, res) => ok(res, await meetingService.update(req.params.id, req.body), 'Meeting updated')),
  remove: asyncHandler(async (req, res) => {
    await meetingService.remove(req.params.id);
    return noContent(res, 'Meeting deleted');
  }),
};
