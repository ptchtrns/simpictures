import 'server-only';

import pool from '@/lib/db/pool';
import { ok, err } from '@/lib/utils/result';
import type SessionUser from '@/types/SessionUser';

export async function getSessions(user: SessionUser) {
  const rows = (
    await pool.query(
      `SELECT public_uuid, ip, platform, location, (public_uuid = $2) AS is_current
       FROM sessions WHERE user_id = $1`,
      [user.id, user.public_session_uuid],
    )
  ).rows;
  return ok(rows);
}

export async function deleteSession(publicUuid: string, user: SessionUser) {
  if (user.public_session_uuid === publicUuid) {
    return err({ reason: 'CurrentSession' as const });
  }

  await pool.query(
    `DELETE FROM sessions WHERE public_uuid = $1 AND user_id = $2`,
    [publicUuid, user.id],
  );

  return ok(undefined);
}
