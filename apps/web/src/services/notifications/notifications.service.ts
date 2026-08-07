import 'server-only';

import { ok } from '@/lib/utils/result';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  selectNotificationsForUser,
  updateNotificationsSeen,
} from '@/db/queries/notifications';

export async function getNotifications(user: SessionUserRow) {
  const rows = await selectNotificationsForUser(user.id);
  return ok(rows);
}

export async function markNotificationsViewed(
  user: SessionUserRow,
  id: number | null,
) {
  await updateNotificationsSeen(id, user.id);
  return ok(undefined);
}
