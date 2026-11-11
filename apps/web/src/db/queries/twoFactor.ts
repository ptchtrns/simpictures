import 'server-only';

import { and, eq, sql } from 'drizzle-orm';

import { db } from '../index';
import { userPasskeys, users } from '../schema';

export async function selectPasskeysForUser(userId: number) {
  return await db
    .select({
      id: userPasskeys.id,
      name: userPasskeys.name,
      createdAt: userPasskeys.createdAt,
      lastUsedAt: userPasskeys.lastUsedAt,
    })
    .from(userPasskeys)
    .where(eq(userPasskeys.userId, userId))
    .orderBy(userPasskeys.createdAt);
}

export type PasskeyRow = Awaited<
  ReturnType<typeof selectPasskeysForUser>
>[number];

export async function selectPasskeyCredentialsForUser(userId: number) {
  return await db
    .select({
      credentialId: userPasskeys.credentialId,
      transports: userPasskeys.transports,
    })
    .from(userPasskeys)
    .where(eq(userPasskeys.userId, userId));
}

export async function selectUserHasPasskeys(userId: number): Promise<boolean> {
  const result = await db
    .select({ id: userPasskeys.id })
    .from(userPasskeys)
    .where(eq(userPasskeys.userId, userId))
    .limit(1);
  return result.length > 0;
}

export async function selectPasskeyByCredentialId(
  userId: number,
  credentialId: string,
) {
  const result = await db
    .select({
      id: userPasskeys.id,
      credentialId: userPasskeys.credentialId,
      publicKey: userPasskeys.publicKey,
      counter: userPasskeys.counter,
      transports: userPasskeys.transports,
    })
    .from(userPasskeys)
    .where(
      and(
        eq(userPasskeys.userId, userId),
        eq(userPasskeys.credentialId, credentialId),
      ),
    )
    .limit(1);
  return result[0] ?? null;
}

/*
 * Adds a passkey. The first one also stores the recovery codes, in the same
 * transaction, so two-factor is never on without them.
 */
export async function insertPasskey(
  values: {
    userId: number;
    name: string;
    credentialId: string;
    publicKey: string;
    counter: number;
    transports: string[] | null;
  },
  recoveryCodeHashes: string[],
): Promise<{ first: boolean }> {
  return db.transaction(async (tx) => {
    // Serializes concurrent registrations, only one of them is the first.
    await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, values.userId))
      .for('update');
    await tx.insert(userPasskeys).values(values);
    const [{ count }] = await tx
      .select({ count: sql<number>`COUNT(*)::int` })
      .from(userPasskeys)
      .where(eq(userPasskeys.userId, values.userId));
    if (count > 1) return { first: false };

    await tx
      .update(users)
      .set({ recoveryCodes: recoveryCodeHashes })
      .where(eq(users.id, values.userId));
    return { first: true };
  });
}

export async function updatePasskeyUsed(
  id: number,
  counter: number,
): Promise<void> {
  await db
    .update(userPasskeys)
    .set({ counter, lastUsedAt: sql`NOW()` })
    .where(eq(userPasskeys.id, id));
}

/*
 * Removing the last passkey turns two-factor off, so its recovery codes go.
 * Null when the user has no such passkey.
 */
export async function deletePasskey(
  id: number,
  userId: number,
): Promise<{ name: string; twoFactorOff: boolean } | null> {
  return db.transaction(async (tx) => {
    const [deleted] = await tx
      .delete(userPasskeys)
      .where(and(eq(userPasskeys.id, id), eq(userPasskeys.userId, userId)))
      .returning({ name: userPasskeys.name });
    if (!deleted) return null;

    const cleared = await tx
      .update(users)
      .set({ recoveryCodes: null })
      .where(
        and(
          eq(users.id, userId),
          sql`NOT EXISTS (
            SELECT 1 FROM ${userPasskeys} WHERE ${userPasskeys.userId} = ${userId}
          )`,
        ),
      )
      .returning({ id: users.id });
    return { name: deleted.name, twoFactorOff: cleared.length > 0 };
  });
}

/* Turns two-factor off: every passkey and recovery code of the user goes. */
export async function deleteTwoFactorForUser(userId: number): Promise<number> {
  return db.transaction(async (tx) => {
    const deleted = await tx
      .delete(userPasskeys)
      .where(eq(userPasskeys.userId, userId))
      .returning({ id: userPasskeys.id });
    await tx
      .update(users)
      .set({ recoveryCodes: null })
      .where(eq(users.id, userId));
    return deleted.length;
  });
}

export async function selectPasskeyCountForUser(
  userId: number,
): Promise<number> {
  const result = await db
    .select({ count: sql<number>`COUNT(*)::int` })
    .from(userPasskeys)
    .where(eq(userPasskeys.userId, userId));
  return result[0]?.count ?? 0;
}

export async function selectRecoveryCodeCount(userId: number): Promise<number> {
  const result = await db
    .select({
      count: sql<number>`COALESCE(CARDINALITY(${users.recoveryCodes}), 0)::int`,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return result[0]?.count ?? 0;
}

export async function updateRecoveryCodes(
  userId: number,
  recoveryCodeHashes: string[],
): Promise<void> {
  await db
    .update(users)
    .set({ recoveryCodes: recoveryCodeHashes })
    .where(eq(users.id, userId));
}

/* Removes the code if the user holds it, false otherwise. */
export async function consumeRecoveryCode(
  userId: number,
  codeHash: string,
): Promise<boolean> {
  const result = await db
    .update(users)
    .set({
      recoveryCodes: sql`ARRAY_REMOVE(${users.recoveryCodes}, ${codeHash})`,
    })
    .where(
      and(eq(users.id, userId), sql`${codeHash} = ANY(${users.recoveryCodes})`),
    )
    .returning({ id: users.id });
  return result.length > 0;
}
