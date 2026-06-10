import 'server-only';

import pool from '@/lib/db/pool';
import { ok } from '@/lib/utils/result';

export async function searchMembers(q: string, limit: number) {
  const rows = (
    await pool.query(
      `SELECT username, pfp, pfp_preview_hash, pfp_storage_version, quick_bio, created_at
       FROM users
       WHERE username ILIKE '%' || $1 || '%' AND status <> 'banned'
       ORDER BY username
       LIMIT $2`,
      [q, limit],
    )
  ).rows;
  return ok(rows);
}
