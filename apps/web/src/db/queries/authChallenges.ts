import 'server-only';

import { and, eq, isNotNull, sql } from 'drizzle-orm';

import { db } from '../index';
import { authChallengeKindEnum, authChallenges } from '../schema';

export type AuthChallengeKind =
  (typeof authChallengeKindEnum.enumValues)[number];

export async function insertAuthChallenge(values: {
  kind: AuthChallengeKind;
  tokenHash: string;
  userId: number | null;
  data: unknown;
  webauthnChallenge: string | null;
  expiresAt: Date;
}): Promise<void> {
  await db
    .insert(authChallenges)
    .values({ ...values, expiresAt: values.expiresAt.toISOString() });
}

export async function selectAuthChallenge(
  kind: AuthChallengeKind,
  tokenHash: string,
) {
  const result = await db
    .select({
      id: authChallenges.id,
      userId: authChallenges.userId,
      data: authChallenges.data,
    })
    .from(authChallenges)
    .where(
      and(
        eq(authChallenges.kind, kind),
        eq(authChallenges.tokenHash, tokenHash),
        sql`${authChallenges.expiresAt} > NOW()`,
      ),
    )
    .limit(1);
  return result[0] ?? null;
}

export async function updateAuthChallengeWebauthn(
  id: number,
  webauthnChallenge: string,
): Promise<void> {
  await db
    .update(authChallenges)
    .set({ webauthnChallenge })
    .where(eq(authChallenges.id, id));
}

/* Returns the WebAuthn challenge and clears it, so each one verifies once. */
export async function takeAuthChallengeWebauthn(
  id: number,
): Promise<string | null> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select({ webauthnChallenge: authChallenges.webauthnChallenge })
      .from(authChallenges)
      .where(
        and(
          eq(authChallenges.id, id),
          isNotNull(authChallenges.webauthnChallenge),
          sql`${authChallenges.expiresAt} > NOW()`,
        ),
      )
      .for('update');
    if (!row) return null;

    await tx
      .update(authChallenges)
      .set({ webauthnChallenge: null })
      .where(eq(authChallenges.id, id));
    return row.webauthnChallenge;
  });
}

/* False when the row was already gone, e.g. used by a concurrent request. */
export async function deleteAuthChallenge(id: number): Promise<boolean> {
  const result = await db
    .delete(authChallenges)
    .where(eq(authChallenges.id, id))
    .returning({ id: authChallenges.id });
  return result.length > 0;
}
