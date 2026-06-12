import 'server-only';

import { ok } from '@/lib/utils/result';
import { deleteSessionByUuid } from '@/db/queries/sessions';

export async function deleteSession(sessionUuid: string) {
  await deleteSessionByUuid(sessionUuid);
  return ok(undefined);
}
