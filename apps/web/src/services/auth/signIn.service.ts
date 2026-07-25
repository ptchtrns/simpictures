import 'server-only';

import bcrypt from 'bcryptjs';
import { USER_ROLE } from '@simpictures/shared';
import { ok, err } from '@/lib/utils/result';
import { selectUserByIdentifier } from '@/db/queries/users';

export async function authenticateUser(identifier: string, password: string) {
  const user = await selectUserByIdentifier(identifier);

  if (!user) return err({ reason: 'UserNotFound' as const });

  if (user.roles.includes(USER_ROLE.BANNED)) {
    return err({ reason: 'Banned' as const, userId: user.id });
  }

  const passwordMatches = await bcrypt.compare(password, user.password);
  if (!passwordMatches) {
    return err({ reason: 'InvalidPassword' as const, userId: user.id });
  }

  return ok({ id: user.id, username: user.username });
}
