import { z } from 'zod';
import { MeetingStatus } from '@prisma/client';

export const createMeetingSchema = z.object({
  body: z.object({
    title: z.string().min(1),
    agenda: z.string().optional(),
    location: z.string().optional(),
    scheduledAt: z.coerce.date(),
  }),
});

export const updateMeetingSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    title: z.string().min(1).optional(),
    agenda: z.string().optional(),
    location: z.string().optional(),
    scheduledAt: z.coerce.date().optional(),
    status: z.nativeEnum(MeetingStatus).optional(),
    minutes: z.string().optional(),
  }),
});

export const meetingIdSchema = z.object({ params: z.object({ id: z.string().uuid() }) });
export const listMeetingsSchema = z.object({
  query: z.object({
    page: z.coerce.number().optional(),
    limit: z.coerce.number().optional(),
    status: z.nativeEnum(MeetingStatus).optional(),
  }),
});
