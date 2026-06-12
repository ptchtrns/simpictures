import 'server-only';

import { pgUser } from '@/app/types/data/pgUser';
import { selectMember } from '@/db/queries/users';

export async function getUserData({
  id,
  username,
}: {
  id?: number;
  username?: string;
}): Promise<pgUser | null> {
  try {
    const user = await selectMember({
      id: id ?? null,
      username: username ?? null,
    });
    if (!user) return null;

    if (user.status === 'banned') {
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
