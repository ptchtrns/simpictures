import 'server-only';

import { ok, err } from '@/lib/utils/result';
import {
  selectSessionsForUser,
  deleteSessionByPublicUuid,
  type SessionUserRow,
} from '@/db/queries/sessions';

export async function getSessions(user: SessionUserRow) {
  const rows = await selectSessionsForUser(user.id, user.publicSessionUuid);
  return ok(rows);
}

export async function deleteSession(publicUuid: string, user: SessionUserRow) {
  if (user.publicSessionUuid === publicUuid) {
    return err({ reason: 'CurrentSession' as const });
  }

  await deleteSessionByPublicUuid(publicUuid, user.id);
  return ok(undefined);
}
