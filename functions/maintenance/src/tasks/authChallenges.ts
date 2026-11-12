import { lt, sql } from 'drizzle-orm';
import { authChallenges } from '@simpictures/db';
import type { Task } from '../types';

/*
 * Drops expired auth steps (two-factor sign-ins, Google sign-ups, passkey
 * registrations). Auth already refuses them, this only keeps the e-mails of
 * abandoned Google sign-ups from piling up.
 */
export const deleteExpiredAuthChallenges: Task = async ({ db }) => {
  const result = await db
    .delete(authChallenges)
    .where(lt(authChallenges.expiresAt, sql`now()`));
  console.log(`Deleted ${result.rowCount ?? 0} expired auth challenges`);
};
