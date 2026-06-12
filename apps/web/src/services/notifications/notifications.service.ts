import 'server-only';

import { ok } from '@/lib/utils/result';
import type SessionUser from '@/types/SessionUser';
import {
  selectNotificationsForUser,
  updateNotificationsSeen,
} from '@/db/queries/notifications';

export async function getNotifications(user: SessionUser) {
  const rows = await selectNotificationsForUser(user.id);
  return ok(rows);
}

export async function markNotificationsViewed(
  user: SessionUser,
  id: number | null,
) {
  await updateNotificationsSeen(id, user.id);
  return ok(undefined);
}
