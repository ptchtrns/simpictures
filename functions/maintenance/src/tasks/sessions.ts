import { lt, or, sql } from 'drizzle-orm';
import { sessions } from '@simpictures/db';
import type { Task } from '../types';

/*
 * Drops sessions idle for 8 weeks and sessions past their hard expiry. Auth
 * already refuses both, this only keeps IPs and locations from piling up.
 * The retention is stated in the Privacy Policy.
 */
export const deleteStaleSessions: Task = async ({ db }) => {
  const result = await db
    .delete(sessions)
    .where(
      or(
        lt(sessions.lastActive, sql`now() - interval '8 weeks'`),
        lt(sessions.until, sql`now()`),
      ),
    );
  console.log(`Deleted ${result.rowCount ?? 0} stale sessions`);
};
