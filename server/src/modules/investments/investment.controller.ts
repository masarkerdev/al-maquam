import type { Request, Response, NextFunction } from 'express';
import { investmentService } from './investment.service';

const TYPES    = ['BUSINESS', 'LAND', 'BUILDING', 'OTHER'];
const STATUSES = ['ACTIVE', 'SOLD', 'CLOSED'];

const bad = (res: Response, message: string) =>
  res.status(400).json({ success: false, error: { message } });

export const investmentController = {
  async list(_req: Request, res: Response, next: NextFunction) {
    try { res.json({ success: true, data: await investmentService.list() }); }
    catch (err) { next(err); }
  },

  async summary(_req: Request, res: Response, next: NextFunction) {
    try { res.json({ success: true, data: await investmentService.summary() }); }
    catch (err) { next(err); }
  },

  async treasury(_req: Request, res: Response, next: NextFunction) {
    try { res.json({ success: true, data: await investmentService.treasury() }); }
    catch (err) { next(err); }
  },

  async ownership(_req: Request, res: Response, next: NextFunction) {
    try { res.json({ success: true, data: await investmentService.ownership() }); }
    catch (err) { next(err); }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const b = req.body ?? {};
      if (!TYPES.includes(b.type)) return bad(res, 'ধরন (business/land/building/other) নির্বাচন করুন');
      if (!b.title || String(b.title).trim().length < 2) return bad(res, 'শিরোনাম দিন');
      const invested = Number(b.investedAmount);
      if (!Number.isFinite(invested) || invested <= 0) return bad(res, 'বিনিয়োগের পরিমাণ দিন');
      const investedAt = new Date(b.investedAt);
      if (isNaN(investedAt.getTime())) return bad(res, 'তারিখ দিন');
      const currentValue = b.currentValue !== undefined && b.currentValue !== '' ? Number(b.currentValue) : undefined;
      if (currentValue !== undefined && (!Number.isFinite(currentValue) || currentValue < 0)) return bad(res, 'সঠিক বর্তমান মূল্য দিন');
      if (b.status !== undefined && !STATUSES.includes(b.status)) return bad(res, 'সঠিক স্ট্যাটাস দিন');

      const data = await investmentService.create({
        type: b.type, title: String(b.title).trim(), description: b.description,
        investedAmount: invested, currentValue, investedAt, status: b.status, note: b.note,
      });
      res.json({ success: true, data });
    } catch (err) { next(err); }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const b = req.body ?? {};
      if (b.type !== undefined && !TYPES.includes(b.type)) return bad(res, 'সঠিক ধরন দিন');
      if (b.status !== undefined && !STATUSES.includes(b.status)) return bad(res, 'সঠিক স্ট্যাটাস দিন');
      const patch: Record<string, unknown> = {};
      if (b.type           !== undefined) patch.type = b.type;
      if (b.title          !== undefined) patch.title = String(b.title).trim();
      if (b.description    !== undefined) patch.description = b.description;
      if (b.investedAmount !== undefined) patch.investedAmount = Number(b.investedAmount);
      if (b.currentValue   !== undefined) patch.currentValue = Number(b.currentValue);
      if (b.investedAt     !== undefined) patch.investedAt = new Date(b.investedAt);
      if (b.status         !== undefined) patch.status = b.status;
      if (b.note           !== undefined) patch.note = b.note;
      const data = await investmentService.update(req.params.id, patch);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  },

  async updateValue(req: Request, res: Response, next: NextFunction) {
    try {
      const v = Number((req.body ?? {}).currentValue);
      if (!Number.isFinite(v) || v < 0) return bad(res, 'সঠিক বর্তমান মূল্য দিন');
      const data = await investmentService.updateValue(req.params.id, v);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try { res.json({ success: true, data: await investmentService.remove(req.params.id) }); }
    catch (err) { next(err); }
  },

  // ── Profit distribution ───────────────────────────────────────────────────
  async listDistributions(_req: Request, res: Response, next: NextFunction) {
    try { res.json({ success: true, data: await investmentService.listDistributions() }); }
    catch (err) { next(err); }
  },

  async getDistribution(req: Request, res: Response, next: NextFunction) {
    try { res.json({ success: true, data: await investmentService.getDistribution(req.params.id) }); }
    catch (err) { next(err); }
  },

  async createDistribution(req: Request, res: Response, next: NextFunction) {
    try {
      const b = req.body ?? {};
      if (!b.title || String(b.title).trim().length < 2) return bad(res, 'শিরোনাম দিন');
      const total = Number(b.totalProfit);
      if (!Number.isFinite(total) || total <= 0) return bad(res, 'মোট মুনাফার পরিমাণ দিন');
      const asOf = new Date(b.asOfDate);
      if (isNaN(asOf.getTime())) return bad(res, 'তারিখ দিন');
      const mode = b.mode === 'PAYOUT' ? 'PAYOUT' : 'REINVEST';
      const data = await investmentService.createDistribution({
        title: String(b.title).trim(), totalProfit: total, asOfDate: asOf, mode, note: b.note,
      });
      res.json({ success: true, data });
    } catch (err) { next(err); }
  },

  async deleteDistribution(req: Request, res: Response, next: NextFunction) {
    try { res.json({ success: true, data: await investmentService.deleteDistribution(req.params.id) }); }
    catch (err) { next(err); }
  },
};
