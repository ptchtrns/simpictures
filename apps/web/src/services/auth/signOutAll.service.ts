import 'server-only';

import { ok } from '@/lib/utils/result';
import type SessionUser from '@/types/SessionUser';
import { deleteSessionsByUserId } from '@/db/queries/sessions';

export async function deleteAllSessions(user: SessionUser) {
  await deleteSessionsByUserId(user.id);
  return ok(undefined);
}
