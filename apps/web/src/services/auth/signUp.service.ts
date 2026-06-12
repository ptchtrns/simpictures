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

  if (await selectBlocklistExists('email', email))
    return err({ reason: 'EmailBanned' as const });

  if (await selectUserUsernameExists(username))
    return err({ reason: 'UsernameUnavailable' as const });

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
  const newUser = await insertUser(
    username,
    email,
    emailKey,
    newsletter,
    agree,
  );
  return ok({ id: newUser.id });
}
