import 'server-only';

import { and, desc, eq, lt, SQL } from 'drizzle-orm';

import { db } from '../index';
import { auditLog, users } from '../schema';

type AuditLogValues = {
  actorId?: number | null;
  action: string;
  targetType: string;
  targetId?: string | number | null;
  metadata?: Record<string, unknown> | null;
};

export async function insertAuditLog(entry: AuditLogValues): Promise<void> {
  await db.insert(auditLog).values({
    actorId: entry.actorId ?? null,
    action: entry.action,
    targetType: entry.targetType,
    targetId: entry.targetId != null ? String(entry.targetId) : null,
    metadata: entry.metadata ?? null,
  });
}

export async function selectAuditLog({
  limit,
  cursor,
  action,
  actorUsername,
  targetType,
}: {
  limit: number;
  cursor?: number;
  action?: string;
  actorUsername?: string;
  targetType?: string;
}) {
  const filters: SQL[] = [];
  // keyset pagination: the identity column is monotonic, so it orders the
  // same way created_at does without ties
  if (cursor !== undefined) filters.push(lt(auditLog.id, cursor));
  if (action) filters.push(eq(auditLog.action, action));
  if (actorUsername) filters.push(eq(users.username, actorUsername));
  if (targetType) filters.push(eq(auditLog.targetType, targetType));

  return db
    .select({
      id: auditLog.id,
      createdAt: auditLog.createdAt,
      actorId: auditLog.actorId,
      actorUsername: users.username,
      action: auditLog.action,
      targetType: auditLog.targetType,
      targetId: auditLog.targetId,
      metadata: auditLog.metadata,
    })
    .from(auditLog)
    .leftJoin(users, eq(auditLog.actorId, users.id))
    .where(filters.length > 0 ? and(...filters) : undefined)
    .orderBy(desc(auditLog.id))
    .limit(limit);
}
