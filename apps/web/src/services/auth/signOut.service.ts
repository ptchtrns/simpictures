import 'server-only';

import pool from '@/lib/db/pool';
import { ok } from '@/lib/utils/result';

export async function deleteSession(sessionUuid: string) {
  await pool.query(`DELETE FROM sessions WHERE uuid = $1`, [sessionUuid]);
  return ok(undefined);
}
