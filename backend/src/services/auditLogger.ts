import { Prisma, Role, NotificationType } from '@prisma/client';
import { prisma } from '../config/db';

export interface LogActivityParams {
  userId: string;
  userName: string;
  userRole: Role;
  action: string;
  module: string;
  entity: string;
  entityId?: string;
  description: string;
  metadata?: any;
}

export interface NotifyParams {
  title: string;
  message: string;
  type: NotificationType;
  module: string;
  entityId?: string;
  targetRole?: Role;
  recipientId?: string;
  actorId?: string;
  actorName?: string;
}

/**
 * Creates an immutable activity audit log record.
 * Supports executing inside an active Prisma transaction client (tx) or main client.
 */
export async function logActivity(
  params: LogActivityParams,
  tx?: Prisma.TransactionClient
): Promise<void> {
  const client = tx || prisma;
  await client.activityLog.create({
    data: {
      userId: params.userId,
      userName: params.userName,
      userRole: params.userRole,
      action: params.action,
      module: params.module,
      entity: params.entity,
      entityId: params.entityId,
      description: params.description,
      metadata: params.metadata ? (params.metadata as Prisma.InputJsonValue) : Prisma.JsonNull,
    },
  });
}

/**
 * Creates a notification record for targeted roles or specific recipients.
 */
export async function notify(
  params: NotifyParams,
  tx?: Prisma.TransactionClient
): Promise<void> {
  const client = tx || prisma;
  await client.notification.create({
    data: {
      title: params.title,
      message: params.message,
      type: params.type,
      module: params.module,
      entityId: params.entityId,
      targetRole: params.targetRole,
      recipientId: params.recipientId,
      actorId: params.actorId,
      actorName: params.actorName,
    },
  });
}
