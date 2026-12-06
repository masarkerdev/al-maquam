import type { Request, Response, NextFunction } from 'express';
import { settingsService } from './settings.service';

/**
 * Self-contained controller — responds with the standard { success, data }
 * envelope directly, so it doesn't depend on any shared response helper paths.
 */
export const settingsController = {
  async get(_req: Request, res: Response, next: NextFunction) {
    try {
      const data = await settingsService.get();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await settingsService.update(req.body ?? {});
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async listRates(_req: Request, res: Response, next: NextFunction) {
    try {
      const data = await settingsService.listRates();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async addRate(req: Request, res: Response, next: NextFunction) {
    try {
      const body  = req.body ?? {};
      const year  = Number(body.effectiveYear);
      const month = Number(body.effectiveMonth);
      const rate  = Number(body.rate);

      if (!Number.isInteger(year) || year < 2000 || year > 3000) {
        return res.status(400).json({ success: false, error: { message: 'সঠিক বছর দিন' } });
      }
      if (!Number.isInteger(month) || month < 1 || month > 12) {
        return res.status(400).json({ success: false, error: { message: 'মাস ১–১২ এর মধ্যে দিন' } });
      }
      if (!Number.isFinite(rate) || rate <= 0) {
        return res.status(400).json({ success: false, error: { message: 'সঠিক টাকার পরিমাণ দিন' } });
      }

      const data = await settingsService.addRate({
        effectiveYear: year, effectiveMonth: month, rate, note: body.note,
      });
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async deleteRate(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await settingsService.deleteRate(req.params.id);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
};
