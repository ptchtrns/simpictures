import 'server-only';

import { and, between, eq, ilike, isNull, ne, or, sql } from 'drizzle-orm';

import type { pgUser } from '@/types/data/pgUser';

import { db } from '../index';
import { airports, pictures, users } from '../schema';

export async function selectUserByIdentifier(identifier: string) {
  const result = await db
    .select({
      id: users.id,
      username: users.username,
      email: users.email,
      password: users.password,
      status: users.status,
    })
    .from(users)
    .where(or(eq(users.username, identifier), eq(users.email, identifier)))
    .limit(1);
  return result[0] ?? null;
}

export async function selectUserByEmail(email: string) {
  const result = await db
    .select({
      id: users.id,
      username: users.username,
      passwordChangeAt: users.passwordChangeAt,
      status: users.status,
    })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  return result[0] ?? null;
}

export async function selectUserForPasswordReset(
  email: string,
  resetKey: string,
) {
  const result = await db
    .select({
      id: users.id,
      passwordChangeAt: users.passwordChangeAt,
      password: users.password,
      username: users.username,
    })
    .from(users)
    .where(and(eq(users.email, email), eq(users.passwordChangeKey, resetKey)))
    .limit(1);
  return result[0] ?? null;
}

export async function selectUserPasswordById(id: number) {
  const result = await db
    .select({ password: users.password })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  return result[0]?.password ?? null;
}

export async function selectUserUsernameExists(
  username: string,
): Promise<boolean> {
  const result = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.username, username))
    .limit(1);
  return result.length > 0;
}

export async function selectUserEmailExists(email: string): Promise<boolean> {
  const result = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  return result.length > 0;
}

export async function insertUser(
  username: string,
  email: string,
  emailKey: string,
  newsletter: boolean,
  agree: boolean,
): Promise<{ id: number }> {
  const result = await db
    .insert(users)
    .values({
      username,
      email,
      password: '',
      emailVerifyKey: emailKey,
      passwordChangeKey: null,
      passwordChangeAt: null,
      quickBio: '',
      bio: '',
      newsletter,
      homeAirportId: null,
      pfp: null,
      pfpPreviewHash: null,
      banner: '#ffffff',
      bannerPreviewHash: null,
      status: 'unverified',
      agree,
    })
    .returning({ id: users.id });
  return result[0];
}

export async function updateUserPassword(
  id: number,
  hashedPassword: string,
): Promise<void> {
  await db
    .update(users)
    .set({ password: hashedPassword, passwordChangeKey: null })
    .where(eq(users.id, id));
}

export async function updateUserPasswordResetKey(
  id: number,
  key: string,
): Promise<void> {
  await db
    .update(users)
    .set({ passwordChangeKey: key, passwordChangeAt: sql`NOW()` })
    .where(eq(users.id, id));
}

export async function updateUserPfpCleared(id: number): Promise<void> {
  await db
    .update(users)
    .set({ pfp: null, pfpPreviewHash: null })
    .where(eq(users.id, id));
}

export async function updateUserBanner(
  id: number,
  banner: string,
): Promise<void> {
  await db
    .update(users)
    .set({ banner, bannerPreviewHash: null })
    .where(eq(users.id, id));
}

export async function updateUserProfile(
  id: number,
  quickBio: string,
  bio: string,
  homeAirportId: number | null,
): Promise<void> {
  await db
    .update(users)
    .set({ quickBio, bio, homeAirportId, lastModified: sql`now()` })
    .where(eq(users.id, id));
}

export async function updateUserNotificationOptions(
  id: number,
  options: Record<string, string>,
): Promise<void> {
  await db
    .update(users)
    .set({ notificationOptions: options })
    .where(eq(users.id, id));
}

export async function updateUserChangelogViewed(id: number): Promise<void> {
  await db.update(users).set({ changelogViewed: true }).where(eq(users.id, id));
}

export async function updateUserPfpIngested(
  id: number,
  key: string,
  hash: string,
  version: number,
): Promise<void> {
  await db
    .update(users)
    .set({ pfp: key, pfpPreviewHash: hash, pfpStorageVersion: version })
    .where(eq(users.id, id));
}

export async function updateUserBannerIngested(
  id: number,
  key: string,
  hash: string,
  version: number,
): Promise<void> {
  await db
    .update(users)
    .set({
      banner: key,
      bannerPreviewHash: hash,
      bannerStorageVersion: version,
    })
    .where(eq(users.id, id));
}

export async function selectMember({
  id,
  username,
}: {
  id?: number | null;
  username?: string | null;
}): Promise<pgUser | null> {
  const result = await db
    .select({
      id: users.id,
      createdAt: users.createdAt,
      username: users.username,
      status: users.status,
      banner: users.banner,
      bannerPreviewHash: users.bannerPreviewHash,
      bannerStorageVersion: users.bannerStorageVersion,
      quickBio: users.quickBio,
      bio: users.bio,
      homeAirportId: users.homeAirportId,
      homeAirportIcao: airports.gpsCode,
      homeAirportName: airports.name,
      pfp: users.pfp,
      pfpPreviewHash: users.pfpPreviewHash,
      pfpStorageVersion: users.pfpStorageVersion,
    })
    .from(users)
    .leftJoin(airports, eq(users.homeAirportId, airports.id))
    .where(
      or(
        id != null ? eq(users.id, id) : sql`false`,
        username != null ? eq(users.username, username) : sql`false`,
      ),
    )
    .limit(1);
  return (result[0] as unknown as pgUser) ?? null;
}

export async function searchMembers(q: string, limit: number) {
  return await db
    .select({
      username: users.username,
      pfp: users.pfp,
      pfpPreviewHash: users.pfpPreviewHash,
      pfpStorageVersion: users.pfpStorageVersion,
      quickBio: users.quickBio,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(and(ilike(users.username, `%${q}%`), ne(users.status, 'banned')))
    .orderBy(users.username)
    .limit(limit);
}

export async function selectUserSubmissionQuota(userId: number) {
  const result = await db
    .select({
      current: sql<number>`COUNT(${pictures.id})`,
      limit: users.submissionsLimit,
    })
    .from(users)
    .leftJoin(
      pictures,
      and(
        eq(pictures.userId, users.id),
        eq(pictures.isPublished, false),
        isNull(pictures.screeningStatus),
      ),
    )
    .where(eq(users.id, userId))
    .groupBy(users.submissionsLimit);
  return result[0] ?? null;
}

export async function selectUserUploadLimit(userId: number) {
  const result = await db
    .select({
      current: sql<number>`COUNT(${pictures.id})`,
      limit: users.submissionsLimit,
      hasAcceptedPicture: sql<boolean>`EXISTS (
        SELECT 1 FROM ${pictures} WHERE ${pictures.userId} = ${users.id} AND ${pictures.isPublished} = TRUE
      )`,
    })
    .from(users)
    .leftJoin(
      pictures,
      and(
        eq(pictures.userId, users.id),
        eq(pictures.screeningStatus, 'queued'),
      ),
    )
    .where(eq(users.id, userId))
    .groupBy(users.submissionsLimit, users.id);
  return result[0] ?? null;
}

export async function selectUsersInRange(start: number, end: number) {
  return await db
    .select({
      username: users.username,
      lastModified: users.lastModified,
    })
    .from(users)
    .where(between(users.id, start, end));
}

export async function selectUserCount(): Promise<number> {
  const result = await db.select({ count: sql<number>`COUNT(*)` }).from(users);
  return Number(result[0]?.count ?? 0);
}

export async function selectModeratorCount(): Promise<number> {
  const result = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(users)
    .where(eq(users.status, 'moderator'));
  return Number(result[0]?.count ?? 0);
}

export async function selectUserByEmailAndKey(email: string, emailKey: string) {
  const result = await db
    .select({ id: users.id, newsletter: users.newsletter })
    .from(users)
    .where(and(eq(users.email, email), eq(users.emailVerifyKey, emailKey)))
    .limit(1);
  return result[0] ?? null;
}

export async function updateUserEmailVerified(id: number): Promise<void> {
  await db
    .update(users)
    .set({ emailVerifyKey: null, status: 'normal', newsletter: null })
    .where(eq(users.id, id));
}

export async function selectUserSharingAndEmail(id: number) {
  const result = await db
    .select({ sharing: users.sharing, email: users.email })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  return result[0] ?? null;
}
