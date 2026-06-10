import 'server-only';

import pool from '@/lib/db/pool';
import bcrypt from 'bcryptjs';
import { ok, err } from '@/lib/utils/result';

export async function authenticateUser(identifier: string, password: string) {
  const user = (
    await pool.query(
      `SELECT id, username, email, password, status FROM users
       WHERE username = $1 OR email = $1`,
      [identifier],
    )
  ).rows[0];

  if (!user) return err({ reason: 'UserNotFound' as const });

  if (user.status === 'banned') {
    return err({ reason: 'Banned' as const, userId: user.id as number });
  }

  const passwordMatches = await bcrypt.compare(password, user.password);
  if (!passwordMatches) {
    return err({
      reason: 'InvalidPassword' as const,
      userId: user.id as number,
    });
  }

  return ok({ id: user.id as number, username: user.username as string });
}
