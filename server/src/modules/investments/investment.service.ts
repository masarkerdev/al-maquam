/**
 * Investments & ownership service.
 *
 *  • Investments  — assets the pooled fund is put into (business / land / building).
 *  • Ownership    — each member's share of the fund, TIME-WEIGHTED by টাকা × সময়
 *                   (how much they paid and how long it has been working).
 */
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { ExpenseStatus } from '@prisma/client';

const DAY = 86_400_000;

type InvestmentInput = {
  type:           string;
  title:          string;
  description?:   string;
  investedAmount: number;
  currentValue?:  number;
  investedAt:     Date;
  status?:        string;
  note?:          string;
};

/* eslint-disable @typescript-eslint/no-explicit-any */
function serialize(r: any) {
  return {
    id:             r.id,
    type:           r.type,
    title:          r.title,
    description:    r.description ?? '',
    investedAmount: Number(r.investedAmount),
    currentValue:   Number(r.currentValue),
    gain:           Number(r.currentValue) - Number(r.investedAmount),
    investedAt:     r.investedAt instanceof Date ? r.investedAt.toISOString().split('T')[0] : r.investedAt,
    status:         r.status,
    note:           r.note ?? '',
    createdAt:      r.createdAt,
    updatedAt:      r.updatedAt,
  };
}

export const investmentService = {
  async list() {
    const rows = await prisma.investment.findMany({
      orderBy: [{ investedAt: 'desc' }, { createdAt: 'desc' }],
    });
    return rows.map(serialize);
  },

  async create(input: InvestmentInput) {
    const t = await this.treasury();
    if (input.investedAmount > t.availableToInvest + 0.5) {
      throw AppError.badRequest(
        `সর্বোচ্চ ৳${Math.floor(t.availableToInvest).toLocaleString('en-US')} বিনিয়োগ করা যাবে (হাতে নগদের ${t.ceilingPct}%)। অন্তত ${t.reservePct}% রিজার্ভ রাখতে হবে।`,
      );
    }
    const row = await prisma.investment.create({
      data: {
        type:           input.type as any,
        title:          input.title,
        description:    input.description ?? '',
        investedAmount: input.investedAmount,
        currentValue:   input.currentValue ?? input.investedAmount,
        investedAt:     input.investedAt,
        status:         (input.status ?? 'ACTIVE') as any,
        note:           input.note ?? '',
      },
    });
    return serialize(row);
  },

  async update(id: string, input: Partial<InvestmentInput>) {
    const exists = await prisma.investment.findUnique({ where: { id } });
    if (!exists) throw AppError.notFound('Investment not found');
    if (input.investedAmount !== undefined) {
      const delta = Number(input.investedAmount) - Number(exists.investedAmount);
      if (delta > 0) {
        const t = await this.treasury();
        if (delta > t.availableToInvest + 0.5) {
          throw AppError.badRequest(
            `বিনিয়োগ আর সর্বোচ্চ ৳${Math.floor(t.availableToInvest).toLocaleString('en-US')} বাড়ানো যাবে (হাতে নগদের ${t.ceilingPct}% সীমা)।`,
          );
        }
      }
    }
    const row = await prisma.investment.update({
      where: { id },
      data: {
        ...(input.type           !== undefined ? { type: input.type as any } : {}),
        ...(input.title          !== undefined ? { title: input.title } : {}),
        ...(input.description     !== undefined ? { description: input.description } : {}),
        ...(input.investedAmount !== undefined ? { investedAmount: input.investedAmount } : {}),
        ...(input.currentValue   !== undefined ? { currentValue: input.currentValue } : {}),
        ...(input.investedAt     !== undefined ? { investedAt: input.investedAt } : {}),
        ...(input.status         !== undefined ? { status: input.status as any } : {}),
        ...(input.note           !== undefined ? { note: input.note } : {}),
      },
    });
    return serialize(row);
  },

  async updateValue(id: string, currentValue: number) {
    const exists = await prisma.investment.findUnique({ where: { id } });
    if (!exists) throw AppError.notFound('Investment not found');
    const row = await prisma.investment.update({ where: { id }, data: { currentValue } });
    return serialize(row);
  },

  async remove(id: string) {
    await prisma.investment.delete({ where: { id } });
    return { ok: true };
  },

  /**
   * Treasury / cash position of the GENERAL fund (share projects excluded).
   *   cash in hand = (চাঁদা + অনুদান) − খরচ − সক্রিয় বিনিয়োগ
   *   invest ceiling = ceilingPct% × (আয় − খরচ)   [default 85%]
   */
  async treasury() {
    const [contribAgg, donationAgg, expenseAgg] = await Promise.all([
      prisma.contribution.aggregate({ _sum: { amountPaid: true } }),
      prisma.donation.aggregate({ _sum: { amount: true } }),
      prisma.expense.aggregate({ _sum: { amount: true }, where: { status: { in: [ExpenseStatus.APPROVED, ExpenseStatus.PAID] } } }),
    ]);
    const income   = Number(contribAgg._sum.amountPaid ?? 0) + Number(donationAgg._sum.amount ?? 0);
    const expenses = Number(expenseAgg._sum.amount ?? 0);

    let invested = 0;
    try {
      const invAgg = await prisma.investment.aggregate({ _sum: { investedAmount: true }, where: { status: 'ACTIVE' as any } });
      invested = Number(invAgg._sum.investedAmount ?? 0);
    } catch { invested = 0; }

    let ceilingPct = 85;
    try {
      const s: any = await prisma.setting.findFirst({ select: { investmentCeilingPercent: true } });
      const v = s ? Number(s.investmentCeilingPercent) : 85;
      if (Number.isFinite(v) && v > 0 && v <= 100) ceilingPct = v;
    } catch { ceilingPct = 85; }

    const base              = income - expenses;
    const investCeiling     = Math.max(0, base * (ceilingPct / 100));
    const cashInHand        = base - invested;
    const availableToInvest = Math.max(0, investCeiling - invested);
    const reservePct        = 100 - ceilingPct;
    const reserveAmount     = Math.max(0, base * (reservePct / 100));

    return {
      income, expenses, base, invested,
      cashInHand, ceilingPct, investCeiling, availableToInvest, reservePct, reserveAmount,
    };
  },

  async summary() {
    const rows = await prisma.investment.findMany();
    let totalInvested = 0, totalCurrentValue = 0;
    const byType: Record<string, { invested: number; current: number; count: number }> = {};
    for (const r of rows) {
      if (r.status === 'CLOSED') continue;
      const inv = Number(r.investedAmount);
      const cur = Number(r.currentValue);
      totalInvested += inv;
      totalCurrentValue += cur;
      const t = byType[r.type] ?? { invested: 0, current: 0, count: 0 };
      t.invested += inv; t.current += cur; t.count += 1;
      byType[r.type] = t;
    }
    return {
      count: rows.length,
      totalInvested,
      totalCurrentValue,
      totalGain: totalCurrentValue - totalInvested,
      byType,
    };
  },

  /**
   * Time-weighted ownership table for all members.
   * weight = Σ (amountPaid × days the money has been held until `asOf`).
   */
  async shareTable(asOfInput?: Date) {
    const asOf = asOfInput ?? new Date();
    // সময় গোনা হয় চাঁদা "কোন মাসের" সেই অনুযায়ী (periodYear/periodMonth),
    // কবে এন্ট্রি/পরিশোধ হলো (paidAt) তার উপর নয় — ফল স্থিতিশীল ও ন্যায্য।
    const paid = await prisma.contribution.findMany({
      where:  { amountPaid: { gt: 0 } },
      select: { memberId: true, amountPaid: true, periodYear: true, periodMonth: true },
    });
    let invRows: Array<{ investedAmount: unknown; currentValue: unknown }> = [];
    try {
      invRows = await prisma.investment.findMany({
        where:  { status: { not: 'CLOSED' } },
        select: { investedAmount: true, currentValue: true },
      });
    } catch {
      invRows = []; // investments টেবিল এখনো তৈরি হয়নি
    }

    const cap = new Map<string, number>();
    const wt  = new Map<string, number>();
    let totalCapital = 0, totalWeight = 0;

    for (const c of paid) {
      const amt   = Number(c.amountPaid);
      const month = c.periodMonth >= 1 && c.periodMonth <= 12 ? c.periodMonth : 1;
      const periodStart = Date.UTC(c.periodYear, month - 1, 1);
      const days  = Math.max(0, (asOf.getTime() - periodStart) / DAY);
      const w     = amt * days;
      cap.set(c.memberId, (cap.get(c.memberId) ?? 0) + amt);
      wt.set(c.memberId,  (wt.get(c.memberId)  ?? 0) + w);
      totalCapital += amt;
      totalWeight  += w;
    }

    let totalInvested = 0, totalCurrentValue = 0;
    for (const i of invRows) {
      totalInvested     += Number(i.investedAmount);
      totalCurrentValue += Number(i.currentValue);
    }
    const totalGain = totalCurrentValue - totalInvested;

    const members = [...cap.keys()].map((memberId) => {
      const capital = cap.get(memberId) ?? 0;
      const weight  = wt.get(memberId) ?? 0;
      const share   = totalWeight > 0 ? weight / totalWeight
                    : totalCapital > 0 ? capital / totalCapital : 0;
      const shareOfGain = totalGain * share;
      return {
        memberId,
        capital,
        sharePercent: share * 100,
        shareOfGain,
        currentValue: capital + shareOfGain,
      };
    });

    return {
      asOf: asOf.toISOString(),
      totalCapital,
      totalInvested,
      totalCurrentValue,
      totalGain,
      members,
    };
  },

  /** Admin ownership report — share table joined with member names. */
  async ownership() {
    const table = await this.shareTable();
    const ids = table.members.map((m) => m.memberId);
    const names = ids.length
      ? await prisma.memberProfile.findMany({
          where:  { id: { in: ids } },
          select: { id: true, membershipNo: true, fullName: true },
        })
      : [];
    const nameMap = new Map(names.map((n) => [n.id, n]));
    const members = table.members
      .map((m) => ({
        ...m,
        membershipNo: nameMap.get(m.memberId)?.membershipNo ?? '—',
        fullName:     nameMap.get(m.memberId)?.fullName ?? '—',
      }))
      .sort((a, b) => b.capital - a.capital);
    return { ...table, members };
  },

  /** One member's equity snapshot (for the member dashboard). */
  async memberEquity(memberId: string) {
    const t = await this.shareTable();
    const m = t.members.find((x) => x.memberId === memberId);
    const distributions = await this.memberDistributions(memberId);
    const totalDistributed = distributions.reduce((s, d) => s + d.amount, 0);
    return {
      capital:      m?.capital ?? 0,
      sharePercent: m?.sharePercent ?? 0,
      shareOfGain:  m?.shareOfGain ?? 0,
      currentValue: m?.currentValue ?? (m?.capital ?? 0),
      totalDistributed,
      distributions,
      fund: {
        totalCapital:      t.totalCapital,
        totalInvested:     t.totalInvested,
        totalCurrentValue: t.totalCurrentValue,
        totalGain:         t.totalGain,
      },
    };
  },

  // ── Profit distribution ───────────────────────────────────────────────────
  async listDistributions() {
    try {
      const rows = await prisma.profitDistribution.findMany({
        orderBy: { asOfDate: 'desc' },
        include: { _count: { select: { entries: true } } },
      });
      return rows.map((r: any) => ({
        id:          r.id,
        title:       r.title,
        totalProfit: Number(r.totalProfit),
        asOfDate:    toDateStr(r.asOfDate),
        mode:        r.mode,
        note:        r.note ?? '',
        memberCount: r._count.entries,
        createdAt:   r.createdAt,
      }));
    } catch {
      return [];
    }
  },

  async getDistribution(id: string) {
    const d: any = await prisma.profitDistribution.findUnique({
      where: { id }, include: { entries: true },
    });
    if (!d) throw AppError.notFound('Distribution not found');
    const ids = d.entries.map((e: any) => e.memberId);
    const names = ids.length
      ? await prisma.memberProfile.findMany({
          where: { id: { in: ids } }, select: { id: true, membershipNo: true, fullName: true },
        })
      : [];
    const nameMap = new Map(names.map((n) => [n.id, n]));
    return {
      id:          d.id,
      title:       d.title,
      totalProfit: Number(d.totalProfit),
      asOfDate:    toDateStr(d.asOfDate),
      mode:        d.mode,
      note:        d.note ?? '',
      createdAt:   d.createdAt,
      entries: d.entries
        .map((e: any) => ({
          memberId:     e.memberId,
          membershipNo: nameMap.get(e.memberId)?.membershipNo ?? '—',
          fullName:     nameMap.get(e.memberId)?.fullName ?? '—',
          sharePercent: Number(e.sharePercent),
          amount:       Number(e.amount),
        }))
        .sort((a: any, b: any) => b.amount - a.amount),
    };
  },

  async createDistribution(input: { title: string; totalProfit: number; asOfDate: string | Date; mode: string; note?: string }) {
    const asOf  = new Date(input.asOfDate);
    const table = await this.shareTable(asOf);
    const entries = table.members
      .filter((m) => m.sharePercent > 0)
      .map((m) => ({
        memberId:     m.memberId,
        sharePercent: Math.round(m.sharePercent * 10000) / 10000,
        amount:       Math.round(input.totalProfit * (m.sharePercent / 100) * 100) / 100,
      }));
    const d = await prisma.profitDistribution.create({
      data: {
        title:       input.title,
        totalProfit: input.totalProfit,
        asOfDate:    asOf,
        mode:        input.mode as any,
        note:        input.note ?? '',
        entries:     { create: entries },
      },
    });
    return this.getDistribution(d.id);
  },

  async deleteDistribution(id: string) {
    await prisma.profitDistribution.delete({ where: { id } });
    return { ok: true };
  },

  async memberDistributions(memberId: string) {
    try {
      const rows: any[] = await prisma.profitDistributionEntry.findMany({
        where:   { memberId },
        include: { distribution: true },
        orderBy: { distribution: { asOfDate: 'desc' } },
      });
      return rows.map((e) => ({
        title:        e.distribution.title,
        asOfDate:     toDateStr(e.distribution.asOfDate),
        mode:         e.distribution.mode as string,
        sharePercent: Number(e.sharePercent),
        amount:       Number(e.amount),
      }));
    } catch {
      return [];
    }
  },
};

function toDateStr(d: unknown): string {
  return d instanceof Date ? d.toISOString().split('T')[0] : String(d);
}
