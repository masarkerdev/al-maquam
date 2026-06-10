import { z } from 'zod';
import { NoticeAudience, NoticePriority } from '@prisma/client';

export const createNoticeSchema = z.object({
  body: z.object({
    title: z.string().min(1),
    body: z.string().min(1),
    audience: z.nativeEnum(NoticeAudience).optional(),
    priority: z.nativeEnum(NoticePriority).optional(),
    isPublished: z.coerce.boolean().optional(),
    expiresAt: z.coerce.date().optional(),
  }),
});

export const updateNoticeSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    title: z.string().min(1).optional(),
    body: z.string().min(1).optional(),
    audience: z.nativeEnum(NoticeAudience).optional(),
    priority: z.nativeEnum(NoticePriority).optional(),
    isPublished: z.coerce.boolean().optional(),
    expiresAt: z.coerce.date().optional(),
  }),
});

export const noticeIdSchema = z.object({ params: z.object({ id: z.string().uuid() }) });
export const listNoticesSchema = z.object({
  query: z.object({
    page: z.coerce.number().optional(),
    limit: z.coerce.number().optional(),
    priority: z.nativeEnum(NoticePriority).optional(),
  }),
});
