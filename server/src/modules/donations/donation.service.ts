import { DonationType, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { getPagination, buildMeta } from '../../utils/pagination';

export const donationService = {
  async list(query: Record<string, unknown>) {
    const { skip, take, page, limit } = getPagination(query);
    const where: Prisma.DonationWhereInput = {};
    if (query.donationType) where.donationType = query.donationType as DonationType;
    if (query.memberId) where.memberId = String(query.memberId);
    if (query.from || query.to) {
      const range: { gte?: Date; lte?: Date } = {};
      if (query.from) range.gte = new Date(query.from as string);
      if (query.to) range.lte = new Date(query.to as string);
      where.donationDate = range;
    }
    const [items, total] = await Promise.all([
      prisma.donation.findMany({ where, skip, take, orderBy: { donationDate: 'desc' } }),
      prisma.donation.count({ where }),
    ]);
    return { items, meta: buildMeta(total, page, limit) };
  },
  async getById(id: string) {
    const d = await prisma.donation.findUnique({ where: { id } });
    if (!d) throw AppError.notFound('Donation not found');
    return d;
  },
  async create(input: Prisma.DonationUncheckedCreateInput, recordedById: string) {
    return prisma.donation.create({ data: { ...input, recordedById } });
  },
  async update(id: string, input: Prisma.DonationUncheckedUpdateInput) {
    await this.getById(id);
    return prisma.donation.update({ where: { id }, data: input });
  },
  async remove(id: string) {
    await this.getById(id);
    await prisma.donation.delete({ where: { id } });
  },
};
