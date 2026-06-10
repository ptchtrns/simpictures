import 'server-only';

import pool from '@/lib/db/pool';
import { ok } from '@/lib/utils/result';
import type { NotificationSettingsPayload } from '@/schemas/settings.schema';
import type SessionUser from '@/types/SessionUser';

export async function getNotificationSettings(user: SessionUser) {
  const result = (
    await pool.query(`SELECT notification_options FROM users WHERE id = $1`, [
      user.id,
    ])
  ).rows[0].notification_options;
  return ok(result);
}

export async function updateNotificationSettings(
  payload: NotificationSettingsPayload,
  user: SessionUser,
) {
  await pool.query(`UPDATE users SET notification_options = $1 WHERE id = $2`, [
    JSON.stringify(payload),
    user.id,
  ]);
  return ok(undefined);
}
