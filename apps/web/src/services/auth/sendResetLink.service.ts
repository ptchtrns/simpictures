import 'server-only';

import { v4 as uuidv4 } from 'uuid';
import pool from '@/lib/db/pool';
import { sendResetLinkEmail } from '@/services/email.service';
import { ok, err } from '@/lib/utils/result';

export async function sendResetLink(email: string) {
  const user = (
    await pool.query(
      `SELECT id, username, password_change_at, status FROM users WHERE email = $1`,
      [email],
    )
  ).rows[0];

  if (!user) return err({ reason: 'UserNotFound' as const });

  if (
    (user.password_change_at &&
      Date.now() - new Date(user.password_change_at).getTime() <
        2 * 60 * 60 * 1000) ||
    user.status === 'banned'
  ) {
    return err({ reason: 'RateLimited' as const });
  }

  const resetKey = uuidv4();

  await sendResetLinkEmail({
    recipientEmail: email,
    recipientUsername: user.username,
    resetKey,
  });

  await pool.query(
    `UPDATE users SET password_change_key = $1, password_change_at = NOW() WHERE id = $2`,
    [resetKey, user.id],
  );

  return ok({ userId: user.id as number, username: user.username as string });
}
