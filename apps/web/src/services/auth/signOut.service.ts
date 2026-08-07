import 'server-only';

import { ok } from '@/lib/utils/result';
import { hashSessionToken } from '@/lib/utils/sessionToken';
import { deleteSessionByUuid } from '@/db/queries/sessions';

export async function deleteSession(sessionToken: string) {
  await deleteSessionByUuid(hashSessionToken(sessionToken));
  return ok(undefined);
}
