/**
 * Member service — all business logic and Prisma queries.
 */

import path from 'path';
import { MemberStatus, Prisma, RoleName } from '@prisma/client';
import { sendMail, approvalMail } from '../../utils/mailer';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { hashPassword } from '../../utils/password';
import { getPagination, buildMeta } from '../../utils/pagination';
import { processImage, safeUnlink, publicPathToAbsolute } from '../../utils/upload';
import type { ListMembersQuery, CreateMemberInput, UpdateMemberInput } from './member.schema';

// ── Safe select (profile card — no sensitive data) ────────────────────────────

const CARD_SELECT = {
  id: true,
  membershipNo: true,
  fullName: true,
  phone: true,
  email: true,
  address: true,
  joinDate: true,
  monthlyContributionAmount: true,
  status: true,
  photoUrl: true,
  nomineeName: true,
  nomineeRelation: true,
  nomineePhone: true,
  nomineeNid: true,
  deletedAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

// ── Query builder ─────────────────────────────────────────────────────────────

function buildWhere(q: Partial<ListMembersQuery>): Prisma.MemberProfileWhereInput {
  const where: Prisma.MemberProfileWhereInput = {};

  // Soft-delete filter (default: exclude deleted)
  if (q.deleted === 'true') {
    where.deletedAt = { not: null };
  } else {
    where.deletedAt = null;
  }

  // Status
  if (q.status) where.status = q.status;

  // Join-date range
  if (q.from || q.to) {
    where.joinDate = {};
    if (q.from) (where.joinDate as Prisma.DateTimeFilter).gte = q.from;
    if (q.to)   (where.joinDate as Prisma.DateTimeFilter).lte = q.to;
  }

  // Monthly amount range
  if (q.minAmount !== undefined || q.maxAmount !== undefined) {
    where.monthlyContributionAmount = {};
    if (q.minAmount !== undefined) {
      (where.monthlyContributionAmount as Prisma.DecimalFilter).gte = q.minAmount;
    }
    if (q.maxAmount !== undefined) {
      (where.monthlyContributionAmount as Prisma.DecimalFilter).lte = q.maxAmount;
    }
  }

  // Has/no photo
  if (q.hasPhoto === 'true')  where.photoUrl = { not: null };
  if (q.hasPhoto === 'false') where.photoUrl = null;

  // Has/no linked account
  if (q.hasAccount === 'true')  where.userId = { not: null };
  if (q.hasAccount === 'false') where.userId = null;

  // Full-text search across four columns
  if (q.q && q.q.length > 0) {
    where.OR = [
      { fullName:     { contains: q.q, mode: 'insensitive' } },
      { membershipNo: { contains: q.q, mode: 'insensitive' } },
      { phone:        { contains: q.q } },
      { email:        { contains: q.q, mode: 'insensitive' } },
    ];
  }

  return where;
}

function buildOrderBy(
  sortBy: ListMembersQuery['sortBy'],
  sortOrder: ListMembersQuery['sortOrder'],
): Prisma.MemberProfileOrderByWithRelationInput {
  return { [sortBy]: sortOrder };
}

// ── Service ───────────────────────────────────────────────────────────────────

export const memberService = {

  // ─────────────────────────────────────── List ─────────────────────────────

  async list(query: Partial<ListMembersQuery>) {
    const page  = Number(query.page  ?? 1);
    const limit = Number(query.limit ?? 20);
    const { skip, take } = getPagination({ page, limit });

    const where   = buildWhere(query);
    const orderBy = buildOrderBy(
      (query.sortBy    ?? 'createdAt') as ListMembersQuery['sortBy'],
      (query.sortOrder ?? 'desc')      as ListMembersQuery['sortOrder'],
    );

    const [items, total] = await Promise.all([
      prisma.memberProfile.findMany({
        where,
        skip,
        take,
        orderBy,
        select: {
          ...CARD_SELECT,
          // Lean counts without loading the full relations
          _count: { select: { contributions: true, donations: true } },
        },
      }),
      prisma.memberProfile.count({ where }),
    ]);

    return { items, meta: buildMeta(total, page, limit) };
  },

  // ─────────────────────────────────── Search (autocomplete) ───────────────

  /** Slim result set for dropdowns and autocomplete. Never includes deleted. */
  async search(q: string, limit = 10) {
    return prisma.memberProfile.findMany({
      where: {
        deletedAt: null,
        OR: [
          { fullName:     { contains: q, mode: 'insensitive' } },
          { membershipNo: { contains: q, mode: 'insensitive' } },
          { phone:        { contains: q } },
          { email:        { contains: q, mode: 'insensitive' } },
        ],
      },
      take: limit,
      orderBy: { fullName: 'asc' },
      select: {
        id: true,
        membershipNo: true,
        fullName: true,
        phone: true,
        email: true,
        status: true,
        photoUrl: true,
      },
    });
  },

  // ──────────────────────────────── Get by ID (card) ────────────────────────

  async getById(id: string) {
    const member = await prisma.memberProfile.findFirst({
      where: { id },            // intentionally no deletedAt filter — admin needs it too
      select: CARD_SELECT,
    });
    if (!member) throw AppError.notFound('Member not found');
    return member;
  },

  // ─────────────────────────────── Full profile view ────────────────────────

  /** Returns complete profile: linked account + recent contributions + stats. */
  async getProfile(id: string) {
    const member = await prisma.memberProfile.findFirst({
      where: { id, deletedAt: null },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            isActive: true,
            lastLoginAt: true,
            role: { select: { name: true } },
          },
        },
        contributions: {
          take: 24,
          orderBy: [{ periodYear: 'desc' }, { periodMonth: 'desc' }],
          select: {
            id: true,
            periodYear: true,
            periodMonth: true,
            amountDue: true,
            amountPaid: true,
            status: true,
            paidAt: true,
            paymentMethod: true,
          },
        },
        _count: {
          select: { contributions: true, donations: true },
        },
      },
    });
    if (!member) throw AppError.notFound('Member not found');
    return member;
  },

  // ──────────────────────────────── Contribution stats ─────────────────────

  async getStats(memberId: string) {
    await this.getById(memberId); // existence check

    const [agg, byStatus, donations] = await Promise.all([
      // Lifetime contribution totals
      prisma.contribution.aggregate({
        where: { memberId },
        _sum:   { amountDue: true, amountPaid: true },
        _count: { _all: true },
      }),

      // Breakdown by status
      prisma.contribution.groupBy({
        by: ['status'],
        where: { memberId },
        _count: { _all: true },
        _sum:   { amountPaid: true },
      }),

      // Lifetime donations
      prisma.donation.aggregate({
        where: { memberId },
        _sum:   { amount: true },
        _count: { _all: true },
      }),
    ]);

    const totalDue  = Number(agg._sum.amountDue  ?? 0);
    const totalPaid = Number(agg._sum.amountPaid ?? 0);

    return {
      contributions: {
        total:          agg._count._all,
        totalDue,
        totalPaid,
        outstanding:    totalDue - totalPaid,
        collectionRate: totalDue > 0 ? Math.round((totalPaid / totalDue) * 10000) / 100 : 0,
        byStatus: byStatus.map((s) => ({
          status: s.status,
          count:  s._count._all,
          paid:   Number(s._sum.amountPaid ?? 0),
        })),
      },
      donations: {
        total:  donations._count._all,
        amount: Number(donations._sum.amount ?? 0),
      },
    };
  },

  // ─────────────────────────────── Member contributions ─────────────────────

  async listContributions(memberId: string, query: Record<string, unknown>) {
    await this.getById(memberId);

    const page  = Number(query.page  ?? 1);
    const limit = Number(query.limit ?? 24);
    const { skip, take } = getPagination({ page, limit });

    const where: Prisma.ContributionWhereInput = { memberId };
    if (query.year) where.periodYear = Number(query.year);

    const [items, total] = await Promise.all([
      prisma.contribution.findMany({
        where,
        skip,
        take,
        orderBy: [{ periodYear: 'desc' }, { periodMonth: 'desc' }],
      }),
      prisma.contribution.count({ where }),
    ]);

    return { items, meta: buildMeta(total, page, limit) };
  },

  // ─────────────────────────────────────── Create ───────────────────────────

  async create(input: CreateMemberInput) {
    const {
      createAccount,
      accountEmail,
      accountPassword,
      ...profileData
    } = input;

    return prisma.$transaction(async (tx) => {
      // 1. Create the member profile
      const member = await tx.memberProfile.create({
        data: {
          membershipNo:              profileData.membershipNo,
          fullName:                  profileData.fullName,
          phone:                     profileData.phone,
          email:                     profileData.email,
          address:                   profileData.address,
          joinDate:                  profileData.joinDate,
          monthlyContributionAmount: profileData.monthlyContributionAmount,
          status:                    profileData.status ?? MemberStatus.ACTIVE,
          photoUrl:                  profileData.photoUrl,
          userId:                    profileData.userId,
          nomineeName:               profileData.nomineeName,
          nomineeRelation:           profileData.nomineeRelation,
          nomineePhone:              profileData.nomineePhone,
          nomineeNid:                profileData.nomineeNid,
        },
        select: { ...CARD_SELECT, id: true },
      });

      // 2. Optionally create a portal login account for this member
      if (createAccount && accountEmail && accountPassword) {
        const role = await tx.role.findUnique({ where: { name: RoleName.MEMBER } });
        if (!role) throw AppError.badRequest('MEMBER role not found — run db:seed first');

        // Guard: email must not already be taken
        const existing = await tx.user.findUnique({ where: { email: accountEmail } });
        if (existing) throw AppError.conflict(`An account already exists for ${accountEmail}`);

        const user = await tx.user.create({
          data: {
            email:        accountEmail,
            passwordHash: await hashPassword(accountPassword),
            roleId:       role.id,
          },
        });

        // Link the new user to the member profile
        await tx.memberProfile.update({
          where: { id: member.id },
          data:  { userId: user.id },
        });

        return { ...member, accountCreated: true, accountEmail };
      }

      return { ...member, accountCreated: false };
    });
  },

  // ─────────────────────────────────────── Update ───────────────────────────

  async update(id: string, input: UpdateMemberInput) {
    await this.getById(id); // existence check

    // Is this member linked to a login account? (to keep the login email in sync)
    const profile = await prisma.memberProfile.findUnique({
      where: { id },
      select: { userId: true },
    });

    // When the profile email changes and the member has a login account, the
    // login email must change too — otherwise they'd keep logging in with the old
    // one. Pre-check that the new email isn't already used by another account.
    const syncLoginEmail = input.email !== undefined && !!profile?.userId;
    if (syncLoginEmail) {
      const clash = await prisma.user.findFirst({
        where: { email: input.email, id: { not: profile!.userId! } },
        select: { id: true },
      });
      if (clash) {
        throw AppError.conflict('এই ইমেলে আরেকটি অ্যাকাউন্ট আছে — ইমেল বদলানো গেল না');
      }
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.memberProfile.update({
        where: { id },
        data:  {
          ...input,
          // Prisma won't accept undefined for scalar fields — strip them
          ...(input.joinDate !== undefined ? { joinDate: input.joinDate } : {}),
        },
        select: CARD_SELECT,
      });

      if (syncLoginEmail) {
        await tx.user.update({
          where: { id: profile!.userId! },
          data:  { email: input.email as string },
        });
      }

      return updated;
    });
  },

  // ──────────────────────────── Change status only ──────────────────────────

  async changeStatus(id: string, status: MemberStatus) {
    await this.getById(id);
    return prisma.memberProfile.update({
      where: { id },
      data:  { status },
      select: CARD_SELECT,
    });
  },

  // ─────────────────────────────────── Soft delete ──────────────────────────

  async softDelete(id: string) {
    const member = await this.getById(id);

    // Block deletion if this member has unsettled contributions
    const unpaid = await prisma.contribution.count({
      where: {
        memberId: id,
        status: { in: ['PENDING', 'PARTIAL'] },
      },
    });
    if (unpaid > 0) {
      throw AppError.conflict(
        `Member has ${unpaid} unsettled contribution(s). Settle or waive them before deleting.`,
      );
    }

    // If member had a photo, delete the file too
    if (member.photoUrl) safeUnlink(publicPathToAbsolute(member.photoUrl));

    return prisma.memberProfile.update({
      where: { id },
      data:  { deletedAt: new Date() },
      select: CARD_SELECT,
    });
  },

  // ─────────────────────────────────────── Restore ──────────────────────────

  async restore(id: string) {
    // Allow finding even deleted members
    const member = await prisma.memberProfile.findUnique({ where: { id } });
    if (!member)           throw AppError.notFound('Member not found');
    if (!member.deletedAt) throw AppError.conflict('Member is not deleted');

    return prisma.memberProfile.update({
      where: { id },
      data:  { deletedAt: null, status: MemberStatus.ACTIVE },
      select: CARD_SELECT,
    });
  },

  // ─────────────────────────────── Photo upload ─────────────────────────────

  async uploadPhoto(memberId: string, tempFilePath: string) {
    const member = await this.getById(memberId);

    // Process: resize → save to uploads/photos/
    const processed = await processImage(tempFilePath, memberId);

    // Delete the old photo file if one exists
    if (member.photoUrl) {
      safeUnlink(publicPathToAbsolute(member.photoUrl));
    }

    // Persist the new public path
    const updated = await prisma.memberProfile.update({
      where: { id: memberId },
      data:  { photoUrl: processed.publicPath },
      select: CARD_SELECT,
    });

    return { ...updated, photo: processed };
  },

  // ─────────────────────────────── Photo delete ─────────────────────────────

  async deletePhoto(memberId: string) {
    const member = await this.getById(memberId);
    if (!member.photoUrl) throw AppError.badRequest('This member has no photo');

    safeUnlink(publicPathToAbsolute(member.photoUrl));

    return prisma.memberProfile.update({
      where: { id: memberId },
      data:  { photoUrl: null },
      select: CARD_SELECT,
    });
  },

  // ─────────────────────────── Ownership guard ──────────────────────────────

  /**
   * A MEMBER user may only read/modify their own profile.
   * Staff roles (ADMIN, ACCOUNTANT, SUPER_ADMIN) may access any profile.
   */
  async assertAccess(user: Express.AuthUser, memberId: string) {
    if (user.role !== RoleName.MEMBER) return; // staff: always allowed

    const own = await prisma.memberProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });

    if (!own || own.id !== memberId) {
      throw AppError.forbidden('You can only access your own profile');
    }
  },

  // ── Next available membership number ──────────────────────────────────────

  async nextMembershipNo(prefix = 'AMF'): Promise<string> {
    const last = await prisma.memberProfile.findFirst({
      where:   { membershipNo: { startsWith: prefix } },
      orderBy: { membershipNo: 'desc' },
      select:  { membershipNo: true },
    });

    if (!last) return `${prefix}-0001`;

    const parts = last.membershipNo.split('-');
    const num   = parseInt(parts[parts.length - 1] ?? '0', 10);
    return `${prefix}-${String(num + 1).padStart(4, '0')}`;
  },

  // ──────────────────────────── Global member stats ─────────────────────────

  /**
   * Foundation-wide member statistics for the admin dashboard.
   * Runs five Prisma queries in parallel to minimise latency.
   */
  async globalStats() {
    const now   = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1); // first of this month

    const [active, inactive, suspended, deleted, newThisMonth, withAccount, withPhoto] =
      await Promise.all([
        prisma.memberProfile.count({ where: { status: 'ACTIVE',    deletedAt: null } }),
        prisma.memberProfile.count({ where: { status: 'INACTIVE',  deletedAt: null } }),
        prisma.memberProfile.count({ where: { status: 'SUSPENDED', deletedAt: null } }),
        prisma.memberProfile.count({ where: { deletedAt: { not: null } } }),
        prisma.memberProfile.count({ where: { deletedAt: null, createdAt: { gte: start } } }),
        prisma.memberProfile.count({ where: { deletedAt: null, userId:   { not: null } } }),
        prisma.memberProfile.count({ where: { deletedAt: null, photoUrl: { not: null } } }),
      ]);

    const total = active + inactive + suspended;

    return {
      total,
      active,
      inactive,
      suspended,
      deleted,
      newThisMonth,
      withAccount,
      withoutAccount: total - withAccount,
      withPhoto,
      withoutPhoto: total - withPhoto,
    };
  },

  /**
   * Approve a self-registered member.
   * Sets member status → ACTIVE, user isActive → true.
   */
  async approve(id: string) {
    const member = await prisma.memberProfile.findUnique({
      where:   { id, deletedAt: null },
      include: { user: true },
    });

    if (!member) throw new AppError(404, 'Member not found', 'NOT_FOUND');
    if (member.status === 'ACTIVE') throw new AppError(409, 'Member is already active', 'ALREADY_ACTIVE');

    await prisma.$transaction(async (tx) => {
      await tx.memberProfile.update({
        where: { id },
        data:  { status: 'ACTIVE' },
      });

      if (member.userId) {
        await tx.user.update({
          where: { id: member.userId },
          data:  { isActive: true },
        });
      }
    });

    // Send approval email
    const emailTo = member.email ?? member.user?.email;
    if (emailTo) {
      const loginUrl = process.env.APP_URL ?? 'https://al-maqam-foundation.vercel.app';
      sendMail(approvalMail({
        to:           emailTo,
        memberName:   member.fullName,
        membershipNo: member.membershipNo,
        loginUrl,
      })).catch(() => { /* email failure should not block approval */ });
    }

    return { id, status: 'ACTIVE', message: 'Member approved successfully' };
  },

  /**
   * Delete a member.
   * Soft delete (Deactivate) — sets deletedAt, keeps all data.
   * Hard delete — removes member + all contributions + donations from DB.
   */
  async deleteMember(id: string, hard = false) {
    const member = await prisma.memberProfile.findUnique({
      where: { id },
    });
    if (!member) throw new AppError(404, 'Member not found', 'NOT_FOUND');

    if (hard) {
      // Hard delete — remove contributions, donations, user, then member
      await prisma.$transaction(async (tx) => {
        // Delete contributions
        await tx.contribution.deleteMany({ where: { memberId: id } });
        // Unlink donations (keep donation record but remove member link)
        await tx.donation.updateMany({
          where: { memberId: id },
          data:  { memberId: null },
        });
        // Delete member profile first (to remove userId FK)
        await tx.memberProfile.delete({ where: { id } });
        // Delete user account so email can be reused
        if (member.userId) {
          await tx.user.delete({ where: { id: member.userId } });
        }
      });
      return { message: 'Member and all related data permanently deleted' };
    } else {
      // Soft delete — set deletedAt, keep data
      await prisma.memberProfile.update({
        where: { id },
        data:  { deletedAt: new Date(), status: 'INACTIVE' },
      });
      return { message: 'Member deactivated' };
    }
  },
};  // ← closes memberService object
