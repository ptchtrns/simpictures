import 'server-only';

import pool from '@/lib/db/pool';
import { ok } from '@/lib/utils/result';
import type SessionUser from '@/types/SessionUser';

export async function deleteAllSessions(user: SessionUser) {
  await pool.query(`DELETE FROM sessions WHERE user_id = $1`, [user.id]);
  return ok(undefined);
}
