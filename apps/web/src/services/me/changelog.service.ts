import 'server-only';

import pool from '@/lib/db/pool';
import { ok } from '@/lib/utils/result';
import type SessionUser from '@/types/SessionUser';

export async function markChangelogViewed(user: SessionUser) {
  await pool.query(`UPDATE users SET changelog_viewed = TRUE WHERE id = $1`, [
    user.id,
  ]);
  return ok(undefined);
}
