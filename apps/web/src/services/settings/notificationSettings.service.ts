import 'server-only';

import { ok } from '@/lib/utils/result';
import type { NotificationSettingsPayload } from '@/schemas/settings.schema';
import type { SessionUserRow } from '@/db/queries/sessions';
import { updateUserNotificationOptions } from '@/db/queries/users';
import { selectUserForNotification } from '@/db/queries/notifications';

export async function getNotificationSettings(user: SessionUserRow) {
  const result = await selectUserForNotification(user.id);
  return ok(result?.notificationOptions ?? null);
}

export async function updateNotificationSettings(
  payload: NotificationSettingsPayload,
  user: SessionUserRow,
) {
  await updateUserNotificationOptions(
    user.id,
    payload as Record<string, string>,
  );
  return ok(undefined);
}
