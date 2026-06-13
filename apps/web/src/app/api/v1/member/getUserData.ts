import 'server-only';

import { pgUser } from '@/types/data/pgUser';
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
      user.pfpPreviewHash = null;
      user.banner = '#000000';
      user.bannerPreviewHash = null;
    }
    return user;
  } catch (error) {
    console.log(error);
    return null;
  }
}
