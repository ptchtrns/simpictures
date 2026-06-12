import 'server-only';

import { ok } from '@/lib/utils/result';
import type { NotificationSettingsPayload } from '@/schemas/settings.schema';
import type SessionUser from '@/types/SessionUser';
import { updateUserNotificationOptions } from '@/db/queries/users';
import { selectUserForNotification } from '@/db/queries/notifications';

export async function getNotificationSettings(user: SessionUser) {
  const result = await selectUserForNotification(user.id);
  return ok(result?.notificationOptions ?? null);
}

export async function updateNotificationSettings(
  payload: NotificationSettingsPayload,
  user: SessionUser,
) {
  await updateUserNotificationOptions(
    user.id,
    payload as Record<string, string>,
  );
  return ok(undefined);
}
