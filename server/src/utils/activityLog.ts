import { ActivityAction, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';

interface LogParams {
  userId?: string | null;
  action: ActivityAction;
  entity: string;
  entityId?: string | null;
  changes?: Prisma.InputJsonValue;
  ip?: string | null;
}

/** Fire-and-forget audit log. Never throws into the request flow. */
export async function logActivity(params: LogParams): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        userId: params.userId ?? null,
        action: params.action,
        entity: params.entity,
        entityId: params.entityId ?? null,
        changes: params.changes ?? Prisma.JsonNull,
        ipAddress: params.ip ?? null,
      },
    });
  } catch (err) {
    console.error('[activityLog] failed to write audit entry:', err);
  }
}
