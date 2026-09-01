import 'server-only';

import bcrypt from 'bcryptjs';
import { USER_ROLE } from '@simpictures/shared';
import { ok, err } from '@/lib/utils/result';
import { selectUserByIdentifier } from '@/db/queries/users';

/*
 * Compared against when the identifier matches no user, so unknown and known
 * identifiers take the same time to reject. Hash of a random string at the
 * same cost factor as real passwords (setPassword uses 13).
 */
const DUMMY_HASH =
  '$2b$13$/Qbxz6FQHD4smQQ6LXtzeu8qq9cAQRRIzTO.uzyWsw1RAHVaqDG1.';

export async function authenticateUser(identifier: string, password: string) {
  const user = await selectUserByIdentifier(identifier);

  if (!user) {
    await bcrypt.compare(password, DUMMY_HASH);
    return err({ reason: 'UserNotFound' as const });
  }

  const passwordMatches = await bcrypt.compare(password, user.password);
  if (!passwordMatches) {
    return err({ reason: 'InvalidPassword' as const, userId: user.id });
  }

  /*
   * Checked only after the password is verified: the ban notice confirms the
   * account exists, so it may only be shown to someone holding the password.
   */
  if (user.roles.some((role) => role.name === USER_ROLE.BANNED)) {
    return err({ reason: 'Banned' as const, userId: user.id });
  }

  return ok({ id: user.id, username: user.username });
}
