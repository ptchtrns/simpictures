import 'server-only';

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

  if (user.status === 'banned') {
    user.username = 'banned';
    user.pfp = null;
    user.pfp_preview_hash = null;
    user.banner = '#000000';
    user.banner_preview_hash = null;
  }

  return ok(user);
}
