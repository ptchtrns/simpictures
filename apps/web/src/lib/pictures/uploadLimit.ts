import 'server-only';

import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import pgConnect from '@/lib/db/pgConnect';

export default async function uploadLimit(): Promise<{
  current: number;
  limit: number;
}> {
  const user = await getSessionUser();

  const client = await pgConnect();

  if (!user) return { current: 0, limit: 0 };

  const { current, limit } = (
    await client.query(
      `
      SELECT
        COUNT(p.id) AS current,
        u.submissions_limit AS limit
      FROM users u
      LEFT JOIN pictures p
        ON p.user_id = u.id
      AND p.is_published = FALSE
      AND p.moderation_status IS NULL
      WHERE u.id = $1
      GROUP BY u.submissions_limit;
    `,
      [user.id],
    )
  ).rows[0];

  return { current: current, limit: limit };
}
