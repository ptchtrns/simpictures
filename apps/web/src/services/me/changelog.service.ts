import 'server-only';

import { ok } from '@/lib/utils/result';
import type { SessionUserRow } from '@/db/queries/sessions';
import { updateUserChangelogViewed } from '@/db/queries/users';

export async function markChangelogViewed(user: SessionUserRow) {
  await updateUserChangelogViewed(user.id);
  return ok(undefined);
}
