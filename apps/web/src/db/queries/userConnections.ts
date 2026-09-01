import 'server-only';

import { and, eq, sql } from 'drizzle-orm';

import { db } from '../index';
import { userConnections, users } from '../schema';

export async function selectUserConnections(userId: number) {
  return await db
    .select({
      provider: userConnections.provider,
      providerUserId: userConnections.providerUserId,
      username: userConnections.username,
      createdAt: userConnections.createdAt,
    })
    .from(userConnections)
    .where(eq(userConnections.userId, userId));
}

export type UserConnectionRow = Awaited<
  ReturnType<typeof selectUserConnections>
>[number];

export async function selectUserConnectionExists(
  userId: number,
  provider: string,
): Promise<boolean> {
  const result = await db
    .select({ id: userConnections.id })
    .from(userConnections)
    .where(
      and(
        eq(userConnections.userId, userId),
        eq(userConnections.provider, provider),
      ),
    )
    .limit(1);
  return result.length > 0;
}

export async function upsertUserConnection(
  userId: number,
  provider: string,
  providerUserId: string,
  username: string,
  providerMemberId?: string,
): Promise<void> {
  await db
    .insert(userConnections)
    .values({ userId, provider, providerUserId, username, providerMemberId })
    .onConflictDoUpdate({
      target: [userConnections.userId, userConnections.provider],
      set: {
        providerUserId: sql`EXCLUDED.provider_user_id`,
        username: sql`EXCLUDED.username`,
        // Keep a known member id if this re-link came through without one.
        providerMemberId: sql`COALESCE(EXCLUDED.provider_member_id, "user_connections"."provider_member_id")`,
      },
    });
}

export async function selectUsernameByDiscordId(
  discordUserId: string,
): Promise<string | null> {
  const result = await db
    .select({ username: users.username })
    .from(userConnections)
    .innerJoin(users, eq(users.id, userConnections.userId))
    .where(
      and(
        eq(userConnections.provider, 'discord'),
        eq(userConnections.providerUserId, discordUserId),
      ),
    )
    .limit(1);
  return result[0]?.username ?? null;
}

export async function selectUserIdByPatreonId(
  patreonUserId: string,
): Promise<number | null> {
  const result = await db
    .select({ userId: userConnections.userId })
    .from(userConnections)
    .where(
      and(
        eq(userConnections.provider, 'patreon'),
        eq(userConnections.providerUserId, patreonUserId),
      ),
    )
    .limit(1);
  return result[0]?.userId ?? null;
}

export async function deleteUserConnection(
  userId: number,
  provider: string,
): Promise<{ providerUserId: string | null } | null> {
  const result = await db
    .delete(userConnections)
    .where(
      and(
        eq(userConnections.userId, userId),
        eq(userConnections.provider, provider),
      ),
    )
    .returning({
      providerUserId: userConnections.providerUserId,
    });
  return result[0] ?? null;
}
