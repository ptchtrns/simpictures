import 'server-only';

import { ok, err } from '@/lib/utils/result';
import type SessionUser from '@/types/SessionUser';
import {
  selectSessionsForUser,
  deleteSessionByPublicUuid,
} from '@/db/queries/sessions';

export async function getSessions(user: SessionUser) {
  const rows = await selectSessionsForUser(user.id, user.public_session_uuid);
  return ok(rows);
}

export async function deleteSession(publicUuid: string, user: SessionUser) {
  if (user.public_session_uuid === publicUuid) {
    return err({ reason: 'CurrentSession' as const });
  }

  await deleteSessionByPublicUuid(publicUuid, user.id);
  return ok(undefined);
}
