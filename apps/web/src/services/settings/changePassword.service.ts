import 'server-only';

import pool from '@/lib/db/pool';
import bcrypt from 'bcryptjs';
import setPassword from '@/services/auth/setPassword';
import { ok, err } from '@/lib/utils/result';
import type SessionUser from '@/types/SessionUser';

export async function changePassword(
  oldPassword: string,
  newPassword: string,
  user: SessionUser,
) {
  const userPassword = (
    await pool.query(`SELECT password FROM users WHERE id = $1`, [user.id])
  ).rows[0]['password'];

  const passwordMatches = await bcrypt.compare(oldPassword, userPassword);
  if (!passwordMatches) return err({ reason: 'IncorrectPassword' as const });

  await setPassword(user.id, newPassword);

  return ok(undefined);
}
