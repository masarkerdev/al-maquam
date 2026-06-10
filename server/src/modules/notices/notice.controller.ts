import { asyncHandler } from '../../utils/asyncHandler';
import { ok, created, noContent } from '../../utils/apiResponse';
import { noticeService } from './notice.service';

export const noticeController = {
  list: asyncHandler(async (req, res) => {
    const { items, meta } = await noticeService.list(req.query, req.user!.role);
    return ok(res, items, 'OK', meta);
  }),
  getById: asyncHandler(async (req, res) => ok(res, await noticeService.getById(req.params.id))),
  create: asyncHandler(async (req, res) => {
    const n = await noticeService.create(req.body, req.user!.id);
    return created(res, n, 'Notice created');
  }),
  update: asyncHandler(async (req, res) => ok(res, await noticeService.update(req.params.id, req.body), 'Notice updated')),
  remove: asyncHandler(async (req, res) => {
    await noticeService.remove(req.params.id);
    return noContent(res, 'Notice deleted');
  }),
};
