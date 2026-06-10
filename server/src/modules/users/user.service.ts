import { RoleName } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { hashPassword } from '../../utils/password';
import { getPagination, buildMeta } from '../../utils/pagination';

const safeSelect = {
  id: true,
  email: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
  role: { select: { id: true, name: true } },
  memberProfile: { select: { id: true, membershipNo: true, fullName: true } },
} as const;

async function roleIdByName(name: RoleName): Promise<string> {
  const role = await prisma.role.findUnique({ where: { name } });
  if (!role) throw AppError.badRequest(`Role ${name} is not configured`);
  return role.id;
}

export const userService = {
  async list(query: Record<string, unknown>) {
    const { skip, take, page, limit } = getPagination(query);
    const where = query.role ? { role: { name: query.role as RoleName } } : {};
    const [items, total] = await Promise.all([
      prisma.user.findMany({ where, select: safeSelect, skip, take, orderBy: { createdAt: 'desc' } }),
      prisma.user.count({ where }),
    ]);
    return { items, meta: buildMeta(total, page, limit) };
  },

  async create(input: { email: string; password: string; role: RoleName; memberProfileId?: string }) {
    const roleId = await roleIdByName(input.role);
    return prisma.user.create({
      data: {
        email: input.email,
        passwordHash: await hashPassword(input.password),
        roleId,
        ...(input.memberProfileId
          ? { memberProfile: { connect: { id: input.memberProfileId } } }
          : {}),
      },
      select: safeSelect,
    });
  },

  async update(id: string, input: { role?: RoleName; isActive?: boolean }) {
    const data: { roleId?: string; isActive?: boolean } = {};
    if (input.role) data.roleId = await roleIdByName(input.role);
    if (input.isActive !== undefined) data.isActive = input.isActive;
    return prisma.user.update({ where: { id }, data, select: safeSelect });
  },

  async deactivate(id: string) {
    // Soft-disable rather than hard delete to preserve audit trails
    return prisma.user.update({ where: { id }, data: { isActive: false }, select: safeSelect });
  },
};
