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

  /** SUPER_ADMIN sets a new password for any account (e.g. a member who forgot theirs). */
  async resetPassword(id: string, newPassword: string) {
    const user = await prisma.user.findUnique({ where: { id }, select: { id: true } });
    if (!user) throw AppError.notFound('User not found');
    return prisma.user.update({
      where: { id },
      data: { passwordHash: await hashPassword(newPassword) },
      select: safeSelect,
    });
  },

  async deactivate(id: string) {
    // Soft-disable rather than hard delete to preserve audit trails
    return prisma.user.update({ where: { id }, data: { isActive: false }, select: safeSelect });
  },

  /**
   * Permanently delete a user account.
   * Safety rails:
   *  - cannot delete your own account
   *  - cannot delete the only remaining Super Admin
   *  - a linked member profile is UNLINKED (kept), not destroyed
   *  - the user's activity-log rows are removed so the FK doesn't block deletion
   */
  async remove(id: string, currentUserId: string) {
    if (id === currentUserId) {
      throw AppError.badRequest('You cannot delete your own account.');
    }

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        role: { select: { name: true } },
        memberProfile: { select: { id: true } },
      },
    });
    if (!user) throw AppError.notFound('User not found');

    // Keep at least one Super Admin in the system
    if (user.role.name === RoleName.SUPER_ADMIN) {
      const superAdmins = await prisma.user.count({
        where: { role: { name: RoleName.SUPER_ADMIN } },
      });
      if (superAdmins <= 1) {
        throw AppError.badRequest('Cannot delete the only Super Admin account.');
      }
    }

    try {
      await prisma.$transaction(async (tx) => {
        // Unlink (don't destroy) any linked member profile
        if (user.memberProfile) {
          await tx.memberProfile.update({
            where: { id: user.memberProfile.id },
            data: { userId: null },
          });
        }
        // Remove this user's activity-log rows (they reference the user id)
        await tx.activityLog.deleteMany({ where: { userId: id } });
        // Finally, delete the account
        await tx.user.delete({ where: { id } });
      });
    } catch (err: unknown) {
      // Foreign-key constraint → user is still referenced elsewhere
      if ((err as { code?: string })?.code === 'P2003') {
        throw AppError.badRequest(
          'This account is linked to other records and cannot be deleted. Deactivate it instead.',
        );
      }
      throw err;
    }
  },
};
