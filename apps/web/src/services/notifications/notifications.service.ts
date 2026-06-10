import 'server-only';

import pool from '@/lib/db/pool';
import { ok } from '@/lib/utils/result';
import type SessionUser from '@/types/SessionUser';

export async function getNotifications(user: SessionUser) {
  const rows = (
    await pool.query(
      `SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC`,
      [user.id],
    )
  ).rows;
  return ok(rows);
}

export async function markNotificationsViewed(
  user: SessionUser,
  id: number | null,
) {
  await pool.query(
    `UPDATE notifications
     SET seen = NOW()
     WHERE (id = $1 OR $1 IS NULL) AND user_id = $2`,
    [id, user.id],
  );
  return ok(undefined);
}
