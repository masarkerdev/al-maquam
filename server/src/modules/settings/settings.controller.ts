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
};
