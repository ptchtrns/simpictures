import 'server-only';

import { createHash } from 'node:crypto';

import { and, eq, inArray, or, SQL, sql } from 'drizzle-orm';

import { db } from '../index';
import { securityEvents } from '../schema';

function getIdentifierHash(identifier: string): string {
  const normalized = identifier.trim().toLowerCase();
  const pepper = process.env.IDENTIFIER_PEPPER || '';
  return createHash('sha256')
    .update(pepper + normalized)
    .digest('hex');
}

type SecurityEventValues = {
  type: string;
  successful: boolean;
  ip: string;
  location: string;
  platform?: string;
  userId?: number;
  identifier?: string;
  resultCode: string;
  supportUuid?: string | null;
};

export async function insertSecurityEvent(
  event: SecurityEventValues,
): Promise<void> {
  await db.insert(securityEvents).values({
    type: event.type,
    successful: event.successful,
    ip: event.ip,
    location: event.location,
    platform: event.platform ?? null,
    userId: event.userId ?? null,
    identifierHash: event.identifier
      ? getIdentifierHash(event.identifier)
      : null,
    resultCode: event.resultCode,
    supportUuid: event.supportUuid ?? null,
  });
}

export async function selectSecurityEventCountExceeds({
  userId,
  ip,
  identifier,
  types,
  limit = 10,
  hours = 2,
  includeSuccessful = false,
}: {
  userId?: number;
  ip?: string;
  identifier?: string;
  types: string[];
  limit?: number;
  hours?: number;
  includeSuccessful?: boolean;
}): Promise<boolean> {
  const orConditions: SQL[] = [];
  if (userId) orConditions.push(eq(securityEvents.userId, userId));
  if (ip) orConditions.push(eq(securityEvents.ip, ip));
  if (identifier)
    orConditions.push(
      eq(securityEvents.identifierHash, getIdentifierHash(identifier)),
    );

  if (orConditions.length === 0 || types.length === 0) return false;

  const result = await db
    .select({ attempts: sql<number>`COUNT(*)` })
    .from(securityEvents)
    .where(
      and(
        or(...orConditions),
        inArray(securityEvents.type, types),
        includeSuccessful ? undefined : eq(securityEvents.successful, false),
        sql`${securityEvents.createdAt} >= NOW() - (${hours} * INTERVAL '1 hour')`,
      ),
    );

  return Number(result[0]?.attempts ?? 0) >= limit;
}
