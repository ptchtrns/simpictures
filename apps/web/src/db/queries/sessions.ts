import 'server-only';

import { and, eq, ne, sql } from 'drizzle-orm';

import type { UserRole } from '@simpictures/shared';

import { db } from '../index';
import { sessions, userPasskeys, userRoles, users } from '../schema';

export async function insertSession(
  userId: number,
  uuid: string,
  ip: string,
  location: string | null,
  platform: string,
  until: Date,
  verified = false,
): Promise<number> {
  const result = await db
    .insert(sessions)
    .values({
      userId,
      uuid,
      ip,
      location,
      platform,
      until: until.toISOString(),
      verifiedAt: verified ? sql`NOW()` : null,
    })
    .returning({ id: sessions.id });
  return result[0].id;
}

/* Last identity check of the session, see identityCheck.service. */
export async function selectSessionVerifiedAt(
  publicUuid: string,
): Promise<string | null> {
  const [row] = await db
    .select({ verifiedAt: sessions.verifiedAt })
    .from(sessions)
    .where(eq(sessions.publicUuid, publicUuid))
    .limit(1);
  return row?.verifiedAt ?? null;
}

export async function updateSessionVerified(publicUuid: string): Promise<void> {
  await db
    .update(sessions)
    .set({ verifiedAt: sql`NOW()` })
    .where(eq(sessions.publicUuid, publicUuid));
}

export async function deleteSessionByUuid(uuid: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.uuid, uuid));
}

export async function deleteSessionsByUserId(userId: number): Promise<void> {
  await db.delete(sessions).where(eq(sessions.userId, userId));
}

/* Revokes every session of the user except the one making the change. */
export async function deleteOtherSessionsByUserId(
  userId: number,
  keepUuid: string,
): Promise<void> {
  await db
    .delete(sessions)
    .where(and(eq(sessions.userId, userId), ne(sessions.uuid, keepUuid)));
}

export async function deleteSessionByPublicUuid(
  publicUuid: string,
  userId: number,
): Promise<void> {
  await db
    .delete(sessions)
    .where(
      and(eq(sessions.publicUuid, publicUuid), eq(sessions.userId, userId)),
    );
}

export async function selectSessionsForUser(
  userId: number,
  currentPublicUuid: string,
) {
  return await db
    .select({
      publicUuid: sessions.publicUuid,
      ip: sessions.ip,
      platform: sessions.platform,
      location: sessions.location,
      isCurrent: sql<boolean>`${sessions.publicUuid} = ${currentPublicUuid}`,
    })
    .from(sessions)
    .where(eq(sessions.userId, userId));
}

export type SessionRow = Awaited<
  ReturnType<typeof selectSessionsForUser>
>[number];

export async function selectSessionWithUser(uuid: string) {
  const result = await db
    .select({
      id: users.id,
      username: users.username,
      quickBio: users.quickBio,
      email: users.email,
      createdAt: users.createdAt,
      pfp: users.pfp,
      pfpPreviewHash: users.pfpPreviewHash,
      pfpStorageVersion: sql<1 | 2>`${users.pfpStorageVersion}`,
      banner: users.banner,
      bannerPreviewHash: users.bannerPreviewHash,
      bannerStorageVersion: sql<1 | 2>`${users.bannerStorageVersion}`,
      // Cast to text[] so node-postgres parses it — see rolesOf in users.ts.
      roles: sql<UserRole[]>`COALESCE((
        SELECT ARRAY_AGG(${userRoles.role})::text[]
        FROM ${userRoles}
        WHERE ${userRoles.userId} = ${users.id}
      ), '{}')`,
      hasTwoFactor: sql<boolean>`EXISTS (
        SELECT 1 FROM ${userPasskeys}
        WHERE ${userPasskeys.userId} = ${users.id}
      )`,
      changelogViewed: users.changelogViewed,
      publicSessionUuid: sessions.publicUuid,
      lastActive: sessions.lastActive,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.uuid, uuid), sql`${sessions.until} > NOW()`))
    .limit(1);
  return result[0] ?? null;
}

export type SessionUserRow = Omit<
  NonNullable<Awaited<ReturnType<typeof selectSessionWithUser>>>,
  'lastActive'
>;

export async function updateSessionLastActive(uuid: string): Promise<void> {
  await db
    .update(sessions)
    .set({ lastActive: sql`NOW()` })
    .where(eq(sessions.uuid, uuid));
}

/*
 * Distinct IPs a user currently holds sessions from. Feeds the moderation
 * panel's blocklist step, which offers them for blocking.
 */
export async function selectSessionIpsForUser(
  userId: number,
): Promise<string[]> {
  const result = await db
    .selectDistinct({ ip: sessions.ip })
    .from(sessions)
    .where(eq(sessions.userId, userId));
  return result.map((row) => row.ip);
}

export async function selectSessionCountForUser(
  userId: number,
): Promise<number> {
  const result = await db
    .select({ count: sql<number>`COUNT(*)::int` })
    .from(sessions)
    .where(eq(sessions.userId, userId));
  return result[0]?.count ?? 0;
}
