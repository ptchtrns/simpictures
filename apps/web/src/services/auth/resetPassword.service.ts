import 'server-only';

import bcrypt from 'bcryptjs';
import setPassword from '@/services/auth/setPassword';
import { ok, err } from '@/lib/utils/result';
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

  return ok(undefined);
}
