import 'server-only';

import { and, desc, eq } from 'drizzle-orm';

import { db } from '../index';
import { notifications, users } from '../schema';
import { sql } from 'drizzle-orm';

export async function selectNotificationExists(
  instance: number,
  codename: string,
): Promise<boolean> {
  const result = await db
    .select({ id: notifications.id })
    .from(notifications)
    .where(
      and(
        eq(notifications.instance, instance),
        eq(notifications.codename, codename),
      ),
    )
    .limit(1);
  return result.length > 0;
}

export async function selectUserForNotification(userId: number) {
  const result = await db
    .select({
      notificationOptions: users.notificationOptions,
      email: users.email,
      username: users.username,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return result[0] ?? null;
}

export async function insertNotification(
  userId: number,
  link: string,
  content: string,
  codename: string,
  image: string | null,
  instance: number,
): Promise<void> {
  await db
    .insert(notifications)
    .values({ userId, link, content, codename, image, instance });
}

export async function selectNotificationsForUser(userId: number) {
  return await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt));
}

export async function updateNotificationsSeen(
  id: number | null,
  userId: number,
): Promise<void> {
  await db
    .update(notifications)
    .set({ seen: sql`NOW()` })
    .where(
      and(
        id !== null ? eq(notifications.id, id) : undefined,
        eq(notifications.userId, userId),
      ),
    );
}
