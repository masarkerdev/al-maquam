import { MeetingStatus, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { getPagination, buildMeta } from '../../utils/pagination';

export const meetingService = {
  async list(query: Record<string, unknown>) {
    const { skip, take, page, limit } = getPagination(query);
    const where: Prisma.MeetingWhereInput = {};
    if (query.status) where.status = query.status as MeetingStatus;
    const [items, total] = await Promise.all([
      prisma.meeting.findMany({ where, skip, take, orderBy: { scheduledAt: 'desc' } }),
      prisma.meeting.count({ where }),
    ]);
    return { items, meta: buildMeta(total, page, limit) };
  },
  async getById(id: string) {
    const m = await prisma.meeting.findUnique({ where: { id } });
    if (!m) throw AppError.notFound('Meeting not found');
    return m;
  },
  async create(input: Prisma.MeetingUncheckedCreateInput, createdById: string) {
    return prisma.meeting.create({ data: { ...input, createdById } });
  },
  async update(id: string, input: Prisma.MeetingUncheckedUpdateInput) {
    await this.getById(id);
    return prisma.meeting.update({ where: { id }, data: input });
  },
  async remove(id: string) {
    await this.getById(id);
    await prisma.meeting.delete({ where: { id } });
  },
};
