/**
 * Share-unit ventures — standalone projects, separate from the general fund.
 *
 *  • A project has a fixed unit price and a target number of units.
 *  • Members buy whole units and may pay in installments.
 *  • Ownership is by amount actually paid (handles partial payments);
 *    paid-units = amountPaid / unitPrice.
 *  • Each member's value = ownership% × project current value; gain = value − paid.
 */
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';

/* eslint-disable @typescript-eslint/no-explicit-any */

type ProjectInput = {
  title:        string;
  description?: string;
  unitPrice:    number;
  totalUnits:   number;
  currentValue?: number;
  status?:      string;
  startedAt:    Date;
  note?:        string;
};

function dateStr(d: unknown): string {
  return d instanceof Date ? d.toISOString().split('T')[0] : String(d);
}

export const shareProjectService = {
  async listProjects() {
    const rows: any[] = await prisma.shareProject.findMany({
      orderBy: [{ startedAt: 'desc' }, { createdAt: 'desc' }],
      include: { holdings: { select: { units: true, amountPaid: true } } },
    });
    return rows.map((p) => {
      const unitPrice = Number(p.unitPrice);
      const current   = Number(p.currentValue);
      const soldUnits = p.holdings.reduce((s: number, h: any) => s + h.units, 0);
      const raised    = p.holdings.reduce((s: number, h: any) => s + Number(h.amountPaid), 0);
      return {
        id:          p.id,
        title:       p.title,
        description: p.description ?? '',
        unitPrice,
        totalUnits:  p.totalUnits,
        targetAmount: unitPrice * p.totalUnits,
        currentValue: current,
        status:      p.status,
        startedAt:   dateStr(p.startedAt),
        note:        p.note ?? '',
        soldUnits,
        raised,
        gain:        current - raised,
        holderCount: p.holdings.length,
      };
    });
  },

  async getProject(id: string) {
    const p: any = await prisma.shareProject.findUnique({
      where: { id }, include: { holdings: true },
    });
    if (!p) throw AppError.notFound('Project not found');

    const unitPrice = Number(p.unitPrice);
    const current   = Number(p.currentValue);
    const totalPaid = p.holdings.reduce((s: number, h: any) => s + Number(h.amountPaid), 0);

    const ids = p.holdings.map((h: any) => h.memberId);
    const names = ids.length
      ? await prisma.memberProfile.findMany({
          where: { id: { in: ids } }, select: { id: true, membershipNo: true, fullName: true },
        })
      : [];
    const nameMap = new Map(names.map((n) => [n.id, n]));

    const holdings = p.holdings
      .map((h: any) => {
        const paid      = Number(h.amountPaid);
        const ownership = totalPaid > 0 ? paid / totalPaid : 0;
        const value     = ownership * current;
        const committed = h.units * unitPrice;
        return {
          id:           h.id,
          memberId:     h.memberId,
          membershipNo: nameMap.get(h.memberId)?.membershipNo ?? '—',
          fullName:     nameMap.get(h.memberId)?.fullName ?? '—',
          units:        h.units,
          amountPaid:   paid,
          paidUnits:    unitPrice > 0 ? paid / unitPrice : 0,
          due:          Math.max(0, committed - paid),
          ownershipPercent: ownership * 100,
          currentValue: value,
          gain:         value - paid,
        };
      })
      .sort((a: any, b: any) => b.amountPaid - a.amountPaid);

    let settlement: any = null;
    try {
      const s: any = await prisma.projectSettlement.findFirst({
        where: { projectId: id }, orderBy: { createdAt: 'desc' }, include: { entries: true },
      });
      if (s) {
        const eids = s.entries.map((e: any) => e.memberId);
        const en = eids.length
          ? await prisma.memberProfile.findMany({ where: { id: { in: eids } }, select: { id: true, membershipNo: true, fullName: true } })
          : [];
        const em = new Map(en.map((n) => [n.id, n]));
        settlement = {
          id:           s.id,
          saleAmount:   Number(s.saleAmount),
          totalCapital: Number(s.totalCapital),
          totalProfit:  Number(s.totalProfit),
          mode:         s.mode,
          asOfDate:     dateStr(s.asOfDate),
          note:         s.note ?? '',
          entries: s.entries
            .map((e: any) => ({
              memberId:     e.memberId,
              membershipNo: em.get(e.memberId)?.membershipNo ?? '—',
              fullName:     em.get(e.memberId)?.fullName ?? '—',
              units:        e.units,
              capital:      Number(e.capital),
              sharePercent: Number(e.sharePercent),
              payout:       Number(e.payout),
              profit:       Number(e.profit),
            }))
            .sort((a: any, b: any) => b.payout - a.payout),
        };
      }
    } catch { settlement = null; }

    return {
      id:          p.id,
      title:       p.title,
      description: p.description ?? '',
      unitPrice,
      totalUnits:  p.totalUnits,
      targetAmount: unitPrice * p.totalUnits,
      currentValue: current,
      status:      p.status,
      startedAt:   dateStr(p.startedAt),
      note:        p.note ?? '',
      soldUnits:   p.holdings.reduce((s: number, h: any) => s + h.units, 0),
      raised:      totalPaid,
      gain:        current - totalPaid,
      holdings,
      settlement,
    };
  },

  async createProject(input: ProjectInput) {
    const p = await prisma.shareProject.create({
      data: {
        title:        input.title,
        description:  input.description ?? '',
        unitPrice:    input.unitPrice,
        totalUnits:   input.totalUnits,
        currentValue: input.currentValue ?? 0,
        status:       (input.status ?? 'FUNDING') as any,
        startedAt:    input.startedAt,
        note:         input.note ?? '',
      },
    });
    return this.getProject(p.id);
  },

  async updateProject(id: string, patch: Record<string, unknown>) {
    const exists = await prisma.shareProject.findUnique({ where: { id } });
    if (!exists) throw AppError.notFound('Project not found');
    await prisma.shareProject.update({ where: { id }, data: patch as any });
    return this.getProject(id);
  },

  async updateValue(id: string, currentValue: number) {
    const exists = await prisma.shareProject.findUnique({ where: { id } });
    if (!exists) throw AppError.notFound('Project not found');
    await prisma.shareProject.update({ where: { id }, data: { currentValue } });
    return this.getProject(id);
  },

  async removeProject(id: string) {
    await prisma.shareProject.delete({ where: { id } });
    return { ok: true };
  },

  // ── Holdings ────────────────────────────────────────────────────────────────
  /** Add units and/or a payment to a member's holding (increments). */
  async addHolding(projectId: string, input: { memberId: string; units: number; amountPaid: number }) {
    await prisma.shareHolding.upsert({
      where:  { uniq_project_member: { projectId, memberId: input.memberId } },
      update: { units: { increment: input.units }, amountPaid: { increment: input.amountPaid } },
      create: { projectId, memberId: input.memberId, units: input.units, amountPaid: input.amountPaid },
    });
    return this.getProject(projectId);
  },

  /** Correct a holding's absolute values. */
  async updateHolding(holdingId: string, patch: { units?: number; amountPaid?: number }) {
    const h = await prisma.shareHolding.findUnique({ where: { id: holdingId } });
    if (!h) throw AppError.notFound('Holding not found');
    await prisma.shareHolding.update({ where: { id: holdingId }, data: patch });
    return this.getProject(h.projectId);
  },

  async removeHolding(holdingId: string) {
    const h = await prisma.shareHolding.findUnique({ where: { id: holdingId } });
    if (!h) throw AppError.notFound('Holding not found');
    await prisma.shareHolding.delete({ where: { id: holdingId } });
    return this.getProject(h.projectId);
  },

  /** Sell/close a project and record each member's payout (capital + profit). */
  async settleProject(projectId: string, input: { saleAmount: number; mode: string; asOfDate: string | Date; note?: string }) {
    const p: any = await prisma.shareProject.findUnique({ where: { id: projectId }, include: { holdings: true } });
    if (!p) throw AppError.notFound('Project not found');

    const totalPaid = p.holdings.reduce((s: number, h: any) => s + Number(h.amountPaid), 0);
    const sale = input.saleAmount;

    const entries = p.holdings.map((h: any) => {
      const capital   = Number(h.amountPaid);
      const ownership = totalPaid > 0 ? capital / totalPaid : 0;
      const payout    = Math.round(ownership * sale * 100) / 100;
      return {
        memberId:     h.memberId,
        units:        h.units,
        capital,
        sharePercent: Math.round(ownership * 100 * 10000) / 10000,
        payout,
        profit:       Math.round((payout - capital) * 100) / 100,
      };
    });

    const s = await prisma.projectSettlement.create({
      data: {
        projectId,
        projectTitle: p.title,
        saleAmount:   sale,
        totalCapital: totalPaid,
        totalProfit:  sale - totalPaid,
        mode:         input.mode as any,
        asOfDate:     new Date(input.asOfDate),
        note:         input.note ?? '',
        entries:      { create: entries },
      },
    });

    await prisma.shareProject.update({
      where: { id: projectId },
      data:  { currentValue: sale, status: 'CLOSED' as any },
    });

    return { settlementId: s.id, project: await this.getProject(projectId) };
  },

  /** A member's settled (sold) projects — for the dashboard. */
  async memberSettlements(memberId: string) {
    try {
      const rows: any[] = await prisma.projectSettlementEntry.findMany({
        where: { memberId }, include: { settlement: true },
        orderBy: { settlement: { asOfDate: 'desc' } },
      });
      return rows.map((e) => ({
        projectTitle: e.settlement.projectTitle,
        asOfDate:     dateStr(e.settlement.asOfDate),
        mode:         e.settlement.mode as string,
        capital:      Number(e.capital),
        profit:       Number(e.profit),
        payout:       Number(e.payout),
      }));
    } catch {
      return [];
    }
  },

  /** A member's share-project holdings (for the member dashboard). */
  async memberProjects(memberId: string) {
    try {
      const holdings: any[] = await prisma.shareHolding.findMany({
        where: { memberId }, include: { project: true },
      });
      if (holdings.length === 0) return [];
      const projectIds = [...new Set(holdings.map((h) => h.projectId))];
      const sums: any[] = await prisma.shareHolding.groupBy({
        by: ['projectId'],
        where: { projectId: { in: projectIds } },
        _sum: { amountPaid: true },
      });
      const totalMap = new Map(sums.map((s) => [s.projectId, Number(s._sum.amountPaid ?? 0)]));

      return holdings.map((h) => {
        const paid      = Number(h.amountPaid);
        const unitPrice = Number(h.project.unitPrice);
        const total     = totalMap.get(h.projectId) ?? 0;
        const ownership = total > 0 ? paid / total : 0;
        const value     = ownership * Number(h.project.currentValue);
        const committed = h.units * unitPrice;
        return {
          projectId:        h.projectId,
          title:            h.project.title,
          status:           h.project.status as string,
          unitPrice,
          units:            h.units,
          paidUnits:        unitPrice > 0 ? paid / unitPrice : 0,
          amountPaid:       paid,
          due:              Math.max(0, committed - paid),
          ownershipPercent: ownership * 100,
          currentValue:     value,
          gain:             value - paid,
        };
      });
    } catch {
      return [];
    }
  },
};
