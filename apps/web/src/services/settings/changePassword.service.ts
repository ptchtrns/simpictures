import 'server-only';

import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import setPassword from '@/services/auth/setPassword';
import { ok, err } from '@/lib/utils/result';
import { hashSessionToken } from '@/lib/utils/sessionToken';
import {
  deleteOtherSessionsByUserId,
  type SessionUserRow,
} from '@/db/queries/sessions';
import { selectUserPasswordById } from '@/db/queries/users';

export async function changePassword(
  oldPassword: string,
  newPassword: string,
  user: SessionUserRow,
) {
  const userPassword = await selectUserPasswordById(user.id);
  if (!userPassword) return err({ reason: 'IncorrectPassword' as const });

  const passwordMatches = await bcrypt.compare(oldPassword, userPassword);
  if (!passwordMatches) return err({ reason: 'IncorrectPassword' as const });

  await setPassword(user.id, newPassword);

  /*
   * A password change is often a response to suspected compromise, so every
   * session except the one making the change is revoked.
   */
  const sessionToken = (await cookies()).get('session')?.value;
  if (sessionToken) {
    await deleteOtherSessionsByUserId(user.id, hashSessionToken(sessionToken));
  }

  return ok(undefined);
}
