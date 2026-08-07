import 'server-only';

import { ok } from '@/lib/utils/result';
import {
  deleteSessionsByUserId,
  type SessionUserRow,
} from '@/db/queries/sessions';

export async function deleteAllSessions(user: SessionUserRow) {
  await deleteSessionsByUserId(user.id);
  return ok(undefined);
}
