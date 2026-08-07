import 'server-only';

import { USER_ROLE } from '@simpictures/shared';
import { ok, err } from '@/lib/utils/result';
import { selectMember } from '@/db/queries/users';

export async function getMember({
  id,
  username,
}: {
  id?: number;
  username?: string;
}) {
  const user = await selectMember({
    id: id ?? null,
    username: username ?? null,
  });

  if (!user) return err({ reason: 'MemberNotFound' as const });

  if (user.roles.includes(USER_ROLE.BANNED)) {
    user.username = 'banned';
    user.pfp = null;
    user.pfpPreviewHash = null;
    user.banner = '#000000';
    user.bannerPreviewHash = null;
  }

  return ok(user);
}
