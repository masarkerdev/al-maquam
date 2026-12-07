import type { Request, Response, NextFunction } from 'express';
import { shareProjectService } from './shareProject.service';

const STATUSES = ['FUNDING', 'ACTIVE', 'CLOSED'];
const bad = (res: Response, message: string) =>
  res.status(400).json({ success: false, error: { message } });

export const shareProjectController = {
  async list(_req: Request, res: Response, next: NextFunction) {
    try { res.json({ success: true, data: await shareProjectService.listProjects() }); }
    catch (err) { next(err); }
  },

  async get(req: Request, res: Response, next: NextFunction) {
    try { res.json({ success: true, data: await shareProjectService.getProject(req.params.id) }); }
    catch (err) { next(err); }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const b = req.body ?? {};
      if (!b.title || String(b.title).trim().length < 2) return bad(res, 'শিরোনাম দিন');
      const unitPrice = Number(b.unitPrice);
      if (!Number.isFinite(unitPrice) || unitPrice <= 0) return bad(res, 'শেয়ারের দাম দিন');
      const totalUnits = Number(b.totalUnits);
      if (!Number.isInteger(totalUnits) || totalUnits <= 0) return bad(res, 'মোট শেয়ার সংখ্যা দিন');
      const startedAt = new Date(b.startedAt);
      if (isNaN(startedAt.getTime())) return bad(res, 'তারিখ দিন');
      const currentValue = b.currentValue !== undefined && b.currentValue !== '' ? Number(b.currentValue) : undefined;
      if (currentValue !== undefined && (!Number.isFinite(currentValue) || currentValue < 0)) return bad(res, 'সঠিক বর্তমান মূল্য দিন');
      if (b.status !== undefined && !STATUSES.includes(b.status)) return bad(res, 'সঠিক স্ট্যাটাস দিন');

      const data = await shareProjectService.createProject({
        title: String(b.title).trim(), description: b.description,
        unitPrice, totalUnits, currentValue, status: b.status, startedAt, note: b.note,
      });
      res.json({ success: true, data });
    } catch (err) { next(err); }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const b = req.body ?? {};
      if (b.status !== undefined && !STATUSES.includes(b.status)) return bad(res, 'সঠিক স্ট্যাটাস দিন');
      const patch: Record<string, unknown> = {};
      if (b.title        !== undefined) patch.title = String(b.title).trim();
      if (b.description  !== undefined) patch.description = b.description;
      if (b.unitPrice    !== undefined) patch.unitPrice = Number(b.unitPrice);
      if (b.totalUnits   !== undefined) patch.totalUnits = Number(b.totalUnits);
      if (b.currentValue !== undefined) patch.currentValue = Number(b.currentValue);
      if (b.status       !== undefined) patch.status = b.status;
      if (b.startedAt    !== undefined) patch.startedAt = new Date(b.startedAt);
      if (b.note         !== undefined) patch.note = b.note;
      const data = await shareProjectService.updateProject(req.params.id, patch);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  },

  async updateValue(req: Request, res: Response, next: NextFunction) {
    try {
      const v = Number((req.body ?? {}).currentValue);
      if (!Number.isFinite(v) || v < 0) return bad(res, 'সঠিক বর্তমান মূল্য দিন');
      res.json({ success: true, data: await shareProjectService.updateValue(req.params.id, v) });
    } catch (err) { next(err); }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try { res.json({ success: true, data: await shareProjectService.removeProject(req.params.id) }); }
    catch (err) { next(err); }
  },

  async addHolding(req: Request, res: Response, next: NextFunction) {
    try {
      const b = req.body ?? {};
      if (!b.memberId) return bad(res, 'সদস্য নির্বাচন করুন');
      const units = Number(b.units ?? 0);
      const amountPaid = Number(b.amountPaid ?? 0);
      if (!Number.isInteger(units) || units < 0) return bad(res, 'শেয়ার সংখ্যা সঠিক দিন');
      if (!Number.isFinite(amountPaid) || amountPaid < 0) return bad(res, 'পরিশোধের পরিমাণ সঠিক দিন');
      if (units === 0 && amountPaid === 0) return bad(res, 'শেয়ার অথবা টাকা দিন');
      const data = await shareProjectService.addHolding(req.params.id, {
        memberId: b.memberId, units, amountPaid,
      });
      res.json({ success: true, data });
    } catch (err) { next(err); }
  },

  async updateHolding(req: Request, res: Response, next: NextFunction) {
    try {
      const b = req.body ?? {};
      const patch: { units?: number; amountPaid?: number } = {};
      if (b.units      !== undefined) patch.units = Number(b.units);
      if (b.amountPaid !== undefined) patch.amountPaid = Number(b.amountPaid);
      res.json({ success: true, data: await shareProjectService.updateHolding(req.params.holdingId, patch) });
    } catch (err) { next(err); }
  },

  async removeHolding(req: Request, res: Response, next: NextFunction) {
    try { res.json({ success: true, data: await shareProjectService.removeHolding(req.params.holdingId) }); }
    catch (err) { next(err); }
  },

  async settle(req: Request, res: Response, next: NextFunction) {
    try {
      const b = req.body ?? {};
      const sale = Number(b.saleAmount);
      if (!Number.isFinite(sale) || sale < 0) return bad(res, 'বিক্রি/নিষ্পত্তির পরিমাণ দিন');
      const asOf = new Date(b.asOfDate);
      if (isNaN(asOf.getTime())) return bad(res, 'তারিখ দিন');
      const mode = ['CASH', 'SAVINGS', 'REINVEST'].includes(b.mode) ? b.mode : 'CASH';
      const data = await shareProjectService.settleProject(req.params.id, {
        saleAmount: sale, mode, asOfDate: asOf, note: b.note,
      });
      res.json({ success: true, data });
    } catch (err) { next(err); }
  },
};
