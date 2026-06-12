import 'server-only';

import { ok } from '@/lib/utils/result';
import { searchMembers as querySearchMembers } from '@/db/queries/users';

export async function searchMembers(q: string, limit: number) {
  const rows = await querySearchMembers(q, limit);
  return ok(rows);
}
