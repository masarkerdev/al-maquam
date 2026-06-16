import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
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

  deleteDonation: asyncHandler(async (req, res) => {
    const donation = await prisma.donation.findUnique({ where: { id: req.params.id } });
    if (!donation) throw new AppError(404, 'Donation not found', 'NOT_FOUND');
    await prisma.donation.delete({ where: { id: req.params.id } });
    ok(res, null, 'Donation deleted successfully');
  }),
};
