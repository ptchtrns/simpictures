import 'server-only';

import bcrypt from 'bcryptjs';
import setPassword from '@/services/auth/setPassword';
import { ok, err } from '@/lib/utils/result';
import type SessionUser from '@/types/SessionUser';
import { selectUserPasswordById } from '@/db/queries/users';

export async function changePassword(
  oldPassword: string,
  newPassword: string,
  user: SessionUser,
) {
  const userPassword = await selectUserPasswordById(user.id);
  if (!userPassword) return err({ reason: 'IncorrectPassword' as const });

  const passwordMatches = await bcrypt.compare(oldPassword, userPassword);
  if (!passwordMatches) return err({ reason: 'IncorrectPassword' as const });

  await setPassword(user.id, newPassword);

  return ok(undefined);
}
