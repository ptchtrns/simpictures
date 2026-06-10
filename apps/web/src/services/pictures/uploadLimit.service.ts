import 'server-only';

import pool from '@/lib/db/pool';
import type SessionUser from '@/types/SessionUser';

export default async function uploadLimit(user: SessionUser | null): Promise<{
  current: number;
  limit: number;
  hasAcceptedPicture: boolean;
}> {
  if (!user) return { current: 0, limit: 0, hasAcceptedPicture: false };

  const { current, limit, has_accepted_picture } = (
    await pool.query(
      `SELECT
        COUNT(p.id) AS current,
        u.submissions_limit AS limit,
        EXISTS (
          SELECT 1 FROM pictures
          WHERE user_id = u.id AND is_published = TRUE
        ) AS has_accepted_picture
      FROM users u
      LEFT JOIN pictures p
        ON p.user_id = u.id
      AND p.moderation_status = 'queued'
      WHERE u.id = $1
      GROUP BY u.submissions_limit, u.id`,
      [user.id],
    )
  ).rows[0];

  return { current, limit, hasAcceptedPicture: has_accepted_picture };
}
