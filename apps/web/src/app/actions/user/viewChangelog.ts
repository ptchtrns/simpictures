'use server';

import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import pool from '@/lib/db/pool';

const viewChangelog = async () => {
  const user = await getSessionUser();

  if (!user) return;

  await pool.query(`UPDATE users SET changelog_viewed = TRUE WHERE id = $1`, [
    user.id,
  ]);

  return;
};

export default viewChangelog;
