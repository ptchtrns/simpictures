import 'server-only';

import pool from '@/lib/db/pool';
import bcrypt from 'bcryptjs';
import setPassword from '@/services/auth/setPassword';
import { ok, err } from '@/lib/utils/result';

export async function resetPassword(
  email: string,
  resetKey: string,
  newPassword: string,
) {
  const user = (
    await pool.query(
      `SELECT id, password_change_at, password, username FROM users
       WHERE email = $1 AND password_change_key = $2`,
      [email, resetKey],
    )
  ).rows[0];

  if (!user) return err({ reason: 'UserNotFound' as const });

  if (
    user.password_change_at &&
    Date.now() - new Date(user.password_change_at).getTime() >
      2 * 60 * 60 * 1000
  ) {
    return err({ reason: 'KeyExpired' as const });
  }

  const passwordMatches = await bcrypt.compare(newPassword, user.password);
  if (passwordMatches) return err({ reason: 'SamePassword' as const });

  await setPassword(user.id, newPassword);

  return ok(undefined);
}
