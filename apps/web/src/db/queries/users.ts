import 'server-only';

import {
  and,
  asc,
  eq,
  exists,
  gt,
  ilike,
  inArray,
  not,
  or,
  sql,
} from 'drizzle-orm';
import { USER_ROLE, UserRoleObject, type UserRole } from '@simpictures/shared';

import { db } from '../index';
import {
  airports,
  pictures,
  userConnections,
  userImageStatusEnum,
  userRoles,
  users,
} from '../schema';

export type UserImageStatus = (typeof userImageStatusEnum.enumValues)[number];

/*
 * Roles of the user row being selected, as a plain array. Kept as one
 * aggregate subquery so no caller has to join and regroup.
 *
 * Cast to text[]: node-postgres has no parser for the `user_role[]` OID and
 * would hand back the array literal as a string, which every caller then
 * treats as an array.
 */
const rolesOf = sql<UserRoleObject[]>`
   COALESCE((
     SELECT JSONB_AGG(
       JSONB_BUILD_OBJECT(
         'name', ${userRoles.role},
         'hidden', ${userRoles.badgeHidden}
       )
     )
     FROM ${userRoles}
     WHERE ${userRoles.userId} = ${users.id}
   ), '[]'::jsonb)
 `;

export const isBanned = sql`EXISTS (
  SELECT 1 FROM ${userRoles}
  WHERE ${userRoles.userId} = ${users.id}
    AND ${userRoles.role} = ${USER_ROLE.BANNED}
)`;

/*
 * Upload limit when no explicit per-user override is set: 10 for staff and
 * boosted Patreon tiers, 5 for a plain verified account or the base Patreon
 * tier, null (no uploads) otherwise.
 */
const derivedUploadLimit = sql<number | null>`(
  CASE
    WHEN EXISTS (
      SELECT 1 FROM ${userRoles}
      WHERE ${userRoles.userId} = ${users.id}
        AND ${userRoles.role} IN (
          ${USER_ROLE.ADMIN}, ${USER_ROLE.SCREENER},
          ${USER_ROLE.PATREON_SUPER_SUPPORTER}, ${USER_ROLE.PATREON_SPONSOR}
        )
    ) THEN 10
    WHEN EXISTS (
      SELECT 1 FROM ${userRoles}
      WHERE ${userRoles.userId} = ${users.id}
        AND ${userRoles.role} IN (${USER_ROLE.EMAIL_VERIFIED}, ${USER_ROLE.PATREON_SUPPORTER})
    ) THEN 5
    ELSE NULL
  END
)`;

const effectiveUploadLimit = sql<
  number | null
>`COALESCE(${users.submissionsLimit}, ${derivedUploadLimit})`;

export async function selectUserByIdentifier(identifier: string) {
  const result = await db
    .select({
      id: users.id,
      username: users.username,
      email: users.email,
      password: users.password,
      roles: rolesOf,
    })
    .from(users)
    .where(or(eq(users.username, identifier), eq(users.email, identifier)))
    .limit(1);
  return result[0] ?? null;
}

export async function selectUserByConnection(
  provider: string,
  providerUserId: string,
) {
  const result = await db
    .select({ id: users.id, username: users.username, roles: rolesOf })
    .from(userConnections)
    .innerJoin(users, eq(users.id, userConnections.userId))
    .where(
      and(
        eq(userConnections.provider, provider),
        eq(userConnections.providerUserId, providerUserId),
      ),
    )
    .limit(1);
  return result[0] ?? null;
}

export async function selectUserByEmail(email: string) {
  const result = await db
    .select({
      id: users.id,
      username: users.username,
      passwordChangeAt: users.passwordChangeAt,
      roles: rolesOf,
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
    .set({
      pfp: null,
      pfpPreviewHash: null,
      pfpStatus: 'ready',
      pfpPending: null,
    })
    .where(eq(users.id, id));
}

export async function updateUserBanner(
  id: number,
  banner: string,
): Promise<void> {
  await db
    .update(users)
    .set({
      banner,
      bannerPreviewHash: null,
      bannerStatus: 'ready',
      bannerPending: null,
    })
    .where(eq(users.id, id));
}

/*
 * Records the key an upload is expected to land under. The live image is left
 * alone: it stays served until the lambda reports this exact key back.
 */
export async function updateUserImagePending(
  id: number,
  imageType: 'avatar' | 'banner',
  key: string,
): Promise<void> {
  await db
    .update(users)
    .set(
      imageType === 'avatar'
        ? { pfpPending: key, pfpStatus: 'processing' }
        : { bannerPending: key, bannerStatus: 'processing' },
    )
    .where(eq(users.id, id));
}

/*
 * Ends a processing run without touching the live image, so an upload that
 * failed, was screened out or was cancelled leaves the profile as it was.
 */
export async function updateUserImagePendingCleared(
  id: number,
  imageType: 'avatar' | 'banner',
  status: Extract<UserImageStatus, 'ready' | 'failed' | 'rejected'>,
): Promise<void> {
  await db
    .update(users)
    .set(
      imageType === 'avatar'
        ? { pfpStatus: status, pfpPending: null }
        : { bannerStatus: status, bannerPending: null },
    )
    .where(eq(users.id, id));
}

export async function selectUserImageState(id: number) {
  const result = await db
    .select({
      pfp: users.pfp,
      pfpPending: users.pfpPending,
      pfpStorageVersion: users.pfpStorageVersion,
      banner: users.banner,
      bannerPending: users.bannerPending,
      bannerStorageVersion: users.bannerStorageVersion,
    })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  return result[0] ?? null;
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

export async function incrementUserAcceptedPhotosCount(
  id: number,
): Promise<void> {
  await db
    .update(users)
    .set({ acceptedPhotosCount: sql`${users.acceptedPhotosCount} + 1` })
    .where(eq(users.id, id));
}

// An overturned rejection, the accept that follows counts the picture again
export async function decrementUserRejectedPhotosCount(
  id: number,
): Promise<void> {
  await db
    .update(users)
    .set({
      rejectedPhotosCount: sql`greatest(${users.rejectedPhotosCount} - 1, 0)`,
    })
    .where(eq(users.id, id));
}

// A revoked acceptance, the reject that follows counts the picture again
export async function decrementUserAcceptedPhotosCount(
  id: number,
): Promise<void> {
  await db
    .update(users)
    .set({
      acceptedPhotosCount: sql`greatest(${users.acceptedPhotosCount} - 1, 0)`,
    })
    .where(eq(users.id, id));
}

export async function incrementUserRejectedPhotosCount(
  id: number,
): Promise<void> {
  await db
    .update(users)
    .set({ rejectedPhotosCount: sql`${users.rejectedPhotosCount} + 1` })
    .where(eq(users.id, id));
}

export async function updateUserPfpIngested(
  id: number,
  key: string,
  hash: string,
  version: number,
): Promise<void> {
  await db
    .update(users)
    .set({
      pfp: key,
      pfpPreviewHash: hash,
      pfpStorageVersion: version,
      pfpStatus: 'ready',
      pfpPending: null,
    })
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
      bannerStatus: 'ready',
      bannerPending: null,
    })
    .where(eq(users.id, id));
}

function selectMemberRows({
  id,
  username,
}: {
  id?: number | null;
  username?: string | null;
}) {
  return db
    .select({
      id: users.id,
      createdAt: users.createdAt,
      username: users.username,
      roles: rolesOf,
      banner: users.banner,
      bannerPreviewHash: users.bannerPreviewHash,
      bannerStorageVersion: sql<1 | 2>`${users.bannerStorageVersion}`,
      bannerStatus: users.bannerStatus,
      quickBio: users.quickBio,
      bio: users.bio,
      homeAirportId: users.homeAirportId,
      homeAirportIcao: airports.gpsCode,
      homeAirportName: airports.name,
      pfp: users.pfp,
      pfpPreviewHash: users.pfpPreviewHash,
      pfpStorageVersion: sql<1 | 2>`${users.pfpStorageVersion}`,
      pfpStatus: users.pfpStatus,
      acceptedPhotosCount: users.acceptedPhotosCount,
      rejectedPhotosCount: users.rejectedPhotosCount,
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
}

export type MemberRow = Awaited<ReturnType<typeof selectMemberRows>>[number];

export async function selectMember(args: {
  id?: number | null;
  username?: string | null;
}): Promise<MemberRow | null> {
  const result = await selectMemberRows(args);
  return result[0] ?? null;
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
      roles: rolesOf,
    })
    .from(users)
    .where(and(ilike(users.username, `%${q}%`), not(isBanned)))
    .orderBy(users.username)
    .limit(limit);
}

export async function selectUserSubmissionQuota(userId: number) {
  const result = await db
    .select({
      current: sql<number>`COUNT(${pictures.id})`,
      limit: effectiveUploadLimit,
    })
    .from(users)
    .leftJoin(
      pictures,
      and(
        eq(pictures.userId, users.id),
        not(inArray(pictures.status, ['accepted', 'rejected'])),
      ),
    )
    .where(eq(users.id, userId))
    .groupBy(users.submissionsLimit, users.id);
  return result[0] ?? null;
}

export async function selectUserUploadLimit(userId: number) {
  const result = await db
    .select({
      current: sql<number>`COUNT(${pictures.id})`,
      limit: effectiveUploadLimit,
      hasAcceptedPicture: sql<boolean>`${exists(
        db
          .select({ id: sql`1` })
          .from(pictures)
          .where(
            and(eq(pictures.userId, users.id), eq(pictures.status, 'accepted')),
          ),
      )}`,
    })
    .from(users)
    .leftJoin(
      pictures,
      and(
        eq(pictures.userId, users.id),
        inArray(pictures.status, ['queued', 'processing', 'draft']),
      ),
    )
    .where(eq(users.id, userId))
    .groupBy(users.submissionsLimit, users.id);
  return result[0] ?? null;
}

/*
 * Everyone with an active Patreon tier, highest tier first then by grant
 * date — the order the support page lists them in.
 */
export async function selectPatreonSupporters() {
  return await db
    .select({
      username: users.username,
      pfp: users.pfp,
      pfpPreviewHash: users.pfpPreviewHash,
      pfpStorageVersion: sql<1 | 2>`${users.pfpStorageVersion}`,
      tier: userRoles.role,
      grantedAt: userRoles.grantedAt,
    })
    .from(userRoles)
    .innerJoin(users, eq(users.id, userRoles.userId))
    .where(
      and(
        inArray(userRoles.role, [
          USER_ROLE.PATREON_SPONSOR,
          USER_ROLE.PATREON_SUPER_SUPPORTER,
          USER_ROLE.PATREON_SUPPORTER,
        ]),
        not(isBanned),
      ),
    )
    .orderBy(
      sql`CASE ${userRoles.role}
        WHEN ${USER_ROLE.PATREON_SPONSOR} THEN 0
        WHEN ${USER_ROLE.PATREON_SUPER_SUPPORTER} THEN 1
        ELSE 2
      END`,
      asc(userRoles.grantedAt),
    );
}

export type PatreonSupporterRow = Awaited<
  ReturnType<typeof selectPatreonSupporters>
>[number];

/*
 * Sitemap sources. Banned members 404 on their profile, so listing them would
 * be submitted to crawlers as a soft 404. Profiles without published pictures
 * are left out of search results.
 */
const hasIndexableProfile = and(
  not(isBanned),
  gt(users.acceptedPhotosCount, 0),
);

export async function selectIndexableMembersInRange(
  offset: number,
  limit: number,
) {
  return await db
    .select({
      username: users.username,
      lastModified: users.lastModified,
    })
    .from(users)
    .where(hasIndexableProfile)
    .orderBy(asc(users.id))
    .limit(limit)
    .offset(offset);
}

export async function selectIndexableMemberCount(): Promise<number> {
  return await db.$count(users, hasIndexableProfile);
}

export async function selectUnbannedUserCount(): Promise<number> {
  const result = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(users)
    .where(not(isBanned));
  return Number(result[0]?.count ?? 0);
}

/*
 * Everyone eligible to vote on highlights: all staff, counted once each even
 * when they hold both staff roles. This is the denominator of the highlight
 * vote threshold.
 */
export async function selectStaffCount(): Promise<number> {
  const result = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(users)
    .where(
      and(
        not(isBanned),
        sql`EXISTS (
          SELECT 1 FROM ${userRoles}
          WHERE ${userRoles.userId} = ${users.id}
            AND ${userRoles.role} IN (${USER_ROLE.SCREENER}, ${USER_ROLE.ADMIN})
        )`,
      ),
    );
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
  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ emailVerifyKey: null, newsletter: null })
      .where(eq(users.id, id));
    await tx
      .insert(userRoles)
      .values({ userId: id, role: USER_ROLE.EMAIL_VERIFIED })
      .onConflictDoNothing();
  });
}

export async function selectUserRoles(userId: number): Promise<UserRole[]> {
  const result = await db
    .select({ role: userRoles.role })
    .from(userRoles)
    .where(eq(userRoles.userId, userId));
  return result.map((row) => row.role);
}

/* Granting a role the user already holds is a no-op, not an error. */
export async function insertUserRole(
  userId: number,
  role: UserRole,
  grantedBy: number | null,
): Promise<void> {
  await db
    .insert(userRoles)
    .values({ userId, role, grantedBy })
    .onConflictDoNothing();
}

export async function updateRoleBadgeHidden(
  userId: number,
  role: UserRole,
  badgeHidden: boolean,
): Promise<void> {
  await db
    .update(userRoles)
    .set({ badgeHidden })
    .where(and(eq(userRoles.userId, userId), eq(userRoles.role, role)));
}

export async function deleteUserRole(
  userId: number,
  role: UserRole,
): Promise<void> {
  await db
    .delete(userRoles)
    .where(and(eq(userRoles.userId, userId), eq(userRoles.role, role)));
}

export async function selectUserSharingAndEmail(id: number) {
  const result = await db
    .select({ sharing: users.sharing, email: users.email })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  return result[0] ?? null;
}

/*
 * The account as the moderation panel needs to see it: identifiers a
 * moderator may edit plus the roles they may grant. Kept apart from
 * selectMember, which feeds the public profile and must not carry the e-mail.
 */
export async function selectUserForModeration(id: number) {
  const result = await db
    .select({
      id: users.id,
      username: users.username,
      email: users.email,
      createdAt: users.createdAt,
      roles: rolesOf,
    })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  return result[0] ?? null;
}

export type ModeratedUserRow = NonNullable<
  Awaited<ReturnType<typeof selectUserForModeration>>
>;

/*
 * Finds a user by whichever identifier a moderator typed. The id branch only
 * runs for an all-digits input, so a numeric username still resolves as a
 * username. Discord IDs are also all-digits, so that branch is tried too;
 * an internal id match wins since it's checked first in the OR.
 */
export async function selectUserByAnyIdentifier(identifier: string) {
  const asId = /^\d+$/.test(identifier) ? Number(identifier) : null;

  const result = await db
    .select({ id: users.id, username: users.username })
    .from(users)
    .where(
      or(
        asId !== null && Number.isSafeInteger(asId)
          ? eq(users.id, asId)
          : sql`false`,
        sql`LOWER(${users.username}) = LOWER(${identifier})`,
        sql`LOWER(${users.email}) = LOWER(${identifier})`,
        exists(
          db
            .select({ id: userConnections.id })
            .from(userConnections)
            .where(
              and(
                eq(userConnections.userId, users.id),
                eq(userConnections.provider, 'discord'),
                eq(userConnections.providerUserId, identifier),
              ),
            ),
        ),
      ),
    )
    .limit(1);
  return result[0] ?? null;
}

export async function updateUserUsername(
  id: number,
  username: string,
): Promise<void> {
  await db
    .update(users)
    .set({ username, lastModified: sql`now()` })
    .where(eq(users.id, id));
}

/*
 * A moderator-set address is treated as verified: it was not the account
 * holder who typed it, so sending them a confirmation link would be asking
 * them to approve a change they did not make.
 */
export async function updateUserEmail(
  id: number,
  email: string,
): Promise<void> {
  await db
    .update(users)
    .set({ email, emailVerifyKey: null, lastModified: sql`now()` })
    .where(eq(users.id, id));
}
