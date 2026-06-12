import 'server-only';

import { ok } from '@/lib/utils/result';
import type SessionUser from '@/types/SessionUser';
import { updateUserChangelogViewed } from '@/db/queries/users';

export async function markChangelogViewed(user: SessionUser) {
  await updateUserChangelogViewed(user.id);
  return ok(undefined);
}
