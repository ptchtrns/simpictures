import 'server-only';

import pool from '@/lib/db/pool';

/**
 *
 * A function, which checks whether a user is authorised or not
 *
 * @returns false or _id
 */

export async function checkSessionValidities(userId: number) {
  try {
    await pool.query(
      `DELETE FROM sessions WHERE user_id = $1 AND until < NOW()`,
      [userId],
    );
  } catch (error) {
    console.log(error);
    return false;
  }
}
