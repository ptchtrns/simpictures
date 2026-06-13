import 'server-only';

import { and, eq, sql } from 'drizzle-orm';

import { db } from '../index';
import { sessions, users } from '../schema';

export async function insertSession(
  userId: number,
  uuid: string,
  ip: string,
  location: string | null,
  platform: string,
  until: Date,
): Promise<void> {
  await db.insert(sessions).values({
    userId,
    uuid,
    ip,
    location,
    platform,
    until: until.toISOString(),
  });
}

export async function deleteSessionByUuid(uuid: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.uuid, uuid));
}

export async function deleteSessionsByUserId(userId: number): Promise<void> {
  await db.delete(sessions).where(eq(sessions.userId, userId));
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
      pfpStorageVersion: users.pfpStorageVersion,
      banner: users.banner,
      bannerPreviewHash: users.bannerPreviewHash,
      bannerStorageVersion: users.bannerStorageVersion,
      status: users.status,
      changelogViewed: users.changelogViewed,
      publicSessionUuid: sessions.publicUuid,
      lastActive: sessions.lastActive,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(eq(sessions.uuid, uuid))
    .limit(1);
  return result[0] ?? null;
}

export async function updateSessionLastActive(uuid: string): Promise<void> {
  await db
    .update(sessions)
    .set({ lastActive: sql`NOW()` })
    .where(eq(sessions.uuid, uuid));
}
