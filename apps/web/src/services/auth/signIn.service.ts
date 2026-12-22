import 'server-only';

import bcrypt from 'bcryptjs';
import { USER_ROLE } from '@simpictures/shared';
import { ok, err } from '@/lib/utils/result';
import { selectUserByIdentifier } from '@/db/queries/users';
import { selectUserHasPasskeys } from '@/db/queries/twoFactor';
import { displayTimestamp } from '@/lib/utils/displayTimestamp';
import sendNotification from '@/services/notification.service';
import { createNewSession } from './createNewSession';
import { startAuthChallenge, type SignInMethod } from './authChallenge.service';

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

const METHOD_LABELS: Record<SignInMethod, string> = {
  password: 'Password',
  google: 'Google',
};

/*
 * Signs in a user whose first factor is verified. Accounts with a passkey get
 * a two-factor step instead of a session, see /auth/two-factor.
 */
export async function completeSignIn(
  userId: number,
  platform: string,
  method: SignInMethod,
) {
  if (await selectUserHasPasskeys(userId)) {
    await startAuthChallenge('two_factor', {
      userId,
      data: { platform, method },
    });
    return 'two_factor_required' as const;
  }

  await signInUser(userId, platform, method);
  return 'signed_in' as const;
}

/*
 * Creates the session and sends the sign-in notification. Verified after
 * the two-factor step, which counts as the session's first identity check.
 */
export async function signInUser(
  userId: number,
  platform: string,
  method: SignInMethod,
  verified = false,
) {
  const session = await createNewSession(userId, platform, verified);

  await sendNotification({
    userId,
    codename: 'sign_in',
    instance: session.id,
    text: `New sign-in from ${platform}, ${session.location}`,
    link: '/settings/account',
    picture: null,
    email: {
      time: `${displayTimestamp(new Date())} UTC`,
      method: METHOD_LABELS[method],
      platform,
      location: session.location,
      ip: session.ip,
    },
  });
}
