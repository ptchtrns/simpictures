import 'server-only';

import pgConnect from '@/lib/db/pgConnect';
import { pgUser } from '@/app/types/data/pgUser';

export async function getUserData({
  id,
  username,
}: {
  id?: number;
  username?: string;
}): Promise<pgUser | null> {
  const client = await pgConnect();
  try {
    const user = (
      await client.query(
        `
        SELECT
            u.id,
            u.created_at,
            u.username,
            u.status,
            u.banner,
            u.banner_preview_hash,
            u.banner_storage_version,
            u.quick_bio,
            u.bio,
            u.home_airport_id,
            a.gps_code AS home_airport_icao,
            a.name AS home_airport_name,
            u.pfp,
            u.pfp_preview_hash,
            u.pfp_storage_version
        FROM users u
        LEFT JOIN airports a ON u.home_airport_id = a.id
        WHERE
            ($1::int IS NOT NULL AND u.id = $1)
            OR ($2::text IS NOT NULL AND u.username = $2)
        LIMIT 1;
      `,
        [id ?? null, username ?? null],
      )
    ).rows[0];
    // check user ban
    if (user && user.status === 'banned') {
      user.username = 'banned';
      user.pfp = null;
      user.pfp_preview_hash = null;
      user.banner = '#000000';
      user.banner_preview_hash = null;
    }
    return user;
  } catch (error) {
    console.log(error);
    return null;
  }
}
