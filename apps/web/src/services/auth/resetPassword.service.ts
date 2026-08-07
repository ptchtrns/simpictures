import 'server-only';

import bcrypt from 'bcryptjs';
import setPassword from '@/services/auth/setPassword';
import { ok, err } from '@/lib/utils/result';
import { deleteSessionsByUserId } from '@/db/queries/sessions';
import { selectUserForPasswordReset } from '@/db/queries/users';

export async function resetPassword(
  email: string,
  resetKey: string,
  newPassword: string,
) {
  const user = await selectUserForPasswordReset(email, resetKey);

  if (!user) return err({ reason: 'UserNotFound' as const });

  if (
    user.passwordChangeAt &&
    Date.now() - new Date(user.passwordChangeAt).getTime() > 2 * 60 * 60 * 1000
  ) {
    return err({ reason: 'KeyExpired' as const });
  }

  const passwordMatches = await bcrypt.compare(newPassword, user.password);
  if (passwordMatches) return err({ reason: 'SamePassword' as const });

  await setPassword(user.id, newPassword);

  /*
   * A reset means the old credentials can no longer be trusted; whoever holds
   * an existing session must sign in again with the new password.
   */
  await deleteSessionsByUserId(user.id);

  return ok(undefined);
}
