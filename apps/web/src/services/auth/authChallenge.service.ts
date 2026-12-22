import 'server-only';

import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { hashSessionToken } from '@/lib/utils/sessionToken';
import {
  deleteAuthChallenge,
  insertAuthChallenge,
  selectAuthChallenge,
  type AuthChallengeKind,
} from '@/db/queries/authChallenges';

export type SignInMethod = 'password' | 'google';

export type AuthChallengeData = {
  two_factor: { platform: string; method: SignInMethod };
  google_sign_up: { googleId: string; email: string; platform: string };
  passkey_registration: null;
  identity_check: null;
};

const TTL_SECONDS = 600;

const cookieName = (kind: AuthChallengeKind) => `auth_${kind}`;

/*
 * Starts a multi-request auth step, replacing any earlier one of the same
 * kind in this browser. The row is the source of truth, the cookie only
 * carries the token that finds it.
 */
export async function startAuthChallenge<K extends AuthChallengeKind>(
  kind: K,
  values: {
    userId: number | null;
    data: AuthChallengeData[K];
    webauthnChallenge?: string;
  },
) {
  const token = randomBytes(32).toString('hex');

  await insertAuthChallenge({
    kind,
    tokenHash: hashSessionToken(token),
    userId: values.userId,
    data: values.data,
    webauthnChallenge: values.webauthnChallenge ?? null,
    expiresAt: new Date(Date.now() + TTL_SECONDS * 1000),
  });

  (await cookies()).set(cookieName(kind), token, {
    httpOnly: true,
    secure: true,
    // lax: Google sign-in sets these on the redirect back from Google
    sameSite: 'lax',
    maxAge: TTL_SECONDS,
    path: '/',
  });
}

export async function getAuthChallenge<K extends AuthChallengeKind>(kind: K) {
  const token = (await cookies()).get(cookieName(kind))?.value;
  if (!token) return null;

  const row = await selectAuthChallenge(kind, hashSessionToken(token));
  if (!row) return null;

  return {
    id: row.id,
    userId: row.userId,
    data: row.data as AuthChallengeData[K],
  };
}

/* False when a concurrent request already finished the step. */
export async function endAuthChallenge(
  kind: AuthChallengeKind,
  id: number,
): Promise<boolean> {
  (await cookies()).delete(cookieName(kind));
  return deleteAuthChallenge(id);
}
