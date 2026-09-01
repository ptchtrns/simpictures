import 'server-only';

import { USER_ROLE } from '@simpictures/shared';
import { selectMember, type MemberRow } from '@/db/queries/users';

export async function getUserData({
  id,
  username,
}: {
  id?: number;
  username?: string;
}): Promise<MemberRow | null> {
  try {
    const user = await selectMember({
      id: id ?? null,
      username: username ?? null,
    });
    if (!user) return null;

    if (user.roles.some((role) => role.name === USER_ROLE.BANNED)) {
      user.username = 'banned';
      user.pfp = null;
      user.pfpPreviewHash = null;
      user.pfpStatus = 'ready';
      user.banner = '#000000';
      user.bannerPreviewHash = null;
      user.bannerStatus = 'ready';
    }
    return user;
  } catch (error) {
    console.log(error);
    return null;
  }
}
