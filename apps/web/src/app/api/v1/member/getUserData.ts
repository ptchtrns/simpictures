import 'server-only';

import { USER_ROLE } from '@simpictures/shared';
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

    if (user.roles.includes(USER_ROLE.BANNED)) {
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
