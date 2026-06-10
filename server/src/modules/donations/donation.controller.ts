import { asyncHandler } from '../../utils/asyncHandler';
import { ok, created, noContent } from '../../utils/apiResponse';
import { donationService } from './donation.service';

export const donationController = {
  list: asyncHandler(async (req, res) => {
    const { items, meta } = await donationService.list(req.query);
    return ok(res, items, 'OK', meta);
  }),
  getById: asyncHandler(async (req, res) => ok(res, await donationService.getById(req.params.id))),
  create: asyncHandler(async (req, res) => {
    const d = await donationService.create(req.body, req.user!.id);
    return created(res, d, 'Donation recorded');
  }),
  update: asyncHandler(async (req, res) => ok(res, await donationService.update(req.params.id, req.body), 'Donation updated')),
  remove: asyncHandler(async (req, res) => {
    await donationService.remove(req.params.id);
    return noContent(res, 'Donation deleted');
  }),
};
