import { Response } from 'express';

export interface PageMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const ok = <T>(res: Response, data: T, message = 'OK', meta?: PageMeta) =>
  res.status(200).json({ success: true, message, data, ...(meta ? { meta } : {}) });

export const created = <T>(res: Response, data: T, message = 'Created') =>
  res.status(201).json({ success: true, message, data });

export const noContent = (res: Response, message = 'Deleted') =>
  res.status(200).json({ success: true, message, data: null });
