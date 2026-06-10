import { NoticeAudience, NoticePriority, Prisma, RoleName } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { getPagination, buildMeta } from '../../utils/pagination';

export const noticeService = {
  async list(query: Record<string, unknown>, viewerRole: RoleName) {
    const { skip, take, page, limit } = getPagination(query);
    const where: Prisma.NoticeWhereInput = {};
    if (query.priority) where.priority = query.priority as NoticePriority;

    // Members only see published notices targeted at ALL or MEMBERS, not yet expired
    if (viewerRole === RoleName.MEMBER) {
      where.isPublished = true;
      where.audience = { in: [NoticeAudience.ALL, NoticeAudience.MEMBERS] };
      where.OR = [{ expiresAt: null }, { expiresAt: { gte: new Date() } }];
    }

    const [items, total] = await Promise.all([
      prisma.notice.findMany({ where, skip, take, orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }] }),
      prisma.notice.count({ where }),
    ]);
    return { items, meta: buildMeta(total, page, limit) };
  },

  async getById(id: string) {
    const n = await prisma.notice.findUnique({ where: { id } });
    if (!n) throw AppError.notFound('Notice not found');
    return n;
  },

  async create(input: Prisma.NoticeUncheckedCreateInput, createdById: string) {
    return prisma.notice.create({
      data: {
        ...input,
        createdById,
        publishedAt: input.isPublished ? new Date() : null,
      },
    });
  },

  async update(id: string, input: Prisma.NoticeUncheckedUpdateInput) {
    const current = await this.getById(id);
    const data: Prisma.NoticeUncheckedUpdateInput = { ...input };
    // Set publishedAt on first publish, clear it when unpublished
    if (input.isPublished === true && !current.isPublished) data.publishedAt = new Date();
    if (input.isPublished === false) data.publishedAt = null;
    return prisma.notice.update({ where: { id }, data });
  },

  async remove(id: string) {
    await this.getById(id);
    await prisma.notice.delete({ where: { id } });
  },
};
