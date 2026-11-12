import 'server-only';

import { ok, err } from '@/lib/utils/result';
import { selectBlocklistExists } from '@/db/queries/blocklist';
import {
  selectUserUsernameExists,
  selectUserEmailExists,
  insertUser,
} from '@/db/queries/users';

export async function checkSignUpEligibility(username: string, email: string) {
  if (await selectBlocklistExists('username', username))
    return err({ reason: 'UsernameBanned' as const });

  if (await selectUserUsernameExists(username))
    return err({ reason: 'UsernameUnavailable' as const });

  return checkEmailEligibility(email);
}

export async function checkEmailEligibility(email: string) {
  if (await selectBlocklistExists('email', email))
    return err({ reason: 'EmailBanned' as const });

  if (await selectUserEmailExists(email))
    return err({ reason: 'EmailUnavailable' as const });

  return ok(undefined);
}

export async function createUser(
  username: string,
  email: string,
  emailKey: string,
  newsletter: boolean,
  agree: boolean,
) {
  try {
    const newUser = await insertUser(
      username,
      email,
      emailKey,
      newsletter,
      agree,
    );
    return ok({ id: newUser.id });
  } catch (error) {
    /*
     * The eligibility check races with concurrent sign-ups; the unique
     * constraints are the source of truth, so a violation here maps to the
     * same errors the check would have returned.
     */
    if (
      error instanceof Error &&
      'code' in error &&
      (error as { code?: string }).code === '23505'
    ) {
      const constraint = (error as { constraint?: string }).constraint ?? '';
      return constraint.includes('email')
        ? err({ reason: 'EmailUnavailable' as const })
        : err({ reason: 'UsernameUnavailable' as const });
    }
    throw error;
  }
}
