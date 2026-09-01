import 'server-only';

import { v4 as uuidv4 } from 'uuid';
import { USER_ROLE } from '@simpictures/shared';
import { sendResetLinkEmail } from '@/services/email.service';
import { ok, err } from '@/lib/utils/result';
import {
  selectUserByEmail,
  updateUserPasswordResetKey,
} from '@/db/queries/users';

export async function sendResetLink(email: string) {
  const user = await selectUserByEmail(email);

  if (!user) return err({ reason: 'UserNotFound' as const });

  if (
    (user.passwordChangeAt &&
      Date.now() - new Date(user.passwordChangeAt).getTime() <
        2 * 60 * 60 * 1000) ||
    user.roles.some((role) => role.name === USER_ROLE.BANNED)
  ) {
    return err({ reason: 'RateLimited' as const });
  }

  const resetKey = uuidv4();

  /* Key is stored first so an emailed link can never point at a key the
   * database failed to record. */
  await updateUserPasswordResetKey(user.id, resetKey);

  await sendResetLinkEmail({
    recipientEmail: email,
    recipientUsername: user.username,
    resetKey,
  });

  return ok({ userId: user.id, username: user.username });
}
