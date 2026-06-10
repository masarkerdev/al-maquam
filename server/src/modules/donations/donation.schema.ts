import { z } from 'zod';
import { DonationType, PaymentMethod } from '@prisma/client';

const donationBody = z.object({
  donorName: z.string().min(1),
  donorPhone: z.string().optional(),
  memberId: z.string().uuid().optional(),
  amount: z.coerce.number().positive(),
  donationType: z.nativeEnum(DonationType).optional(),
  donationDate: z.coerce.date(),
  paymentMethod: z.nativeEnum(PaymentMethod).optional(),
  referenceNo: z.string().optional(),
  isAnonymous: z.coerce.boolean().optional(),
  note: z.string().optional(),
});

export const createDonationSchema = z.object({ body: donationBody });
export const updateDonationSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: donationBody.partial(),
});
export const donationIdSchema = z.object({ params: z.object({ id: z.string().uuid() }) });
export const listDonationsSchema = z.object({
  query: z.object({
    page: z.coerce.number().optional(),
    limit: z.coerce.number().optional(),
    donationType: z.nativeEnum(DonationType).optional(),
    memberId: z.string().uuid().optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
  }),
});
