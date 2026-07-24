import 'server-only';

import { eq, sql } from 'drizzle-orm';

import { db } from '../index';
import { gdprExportRequests, users } from '../schema';

export async function insertGdprExportRequest(
  userId: number,
  triggeredBy: number,
  expiresAt: Date,
) {
  const result = await db
    .insert(gdprExportRequests)
    .values({
      userId,
      triggeredBy,
      expiresAt: expiresAt.toISOString(),
    })
    .returning({ id: gdprExportRequests.id });
  return result[0].id;
}

export async function selectGdprExportRequestWithUser(id: string) {
  const result = await db
    .select({
      id: gdprExportRequests.id,
      userId: gdprExportRequests.userId,
      createdAt: gdprExportRequests.createdAt,
      completedAt: gdprExportRequests.completedAt,
      openedAt: gdprExportRequests.openedAt,
      downloadedAt: gdprExportRequests.downloadedAt,
      expiresAt: gdprExportRequests.expiresAt,
      username: users.username,
      email: users.email,
      password: users.password,
    })
    .from(gdprExportRequests)
    .innerJoin(users, eq(gdprExportRequests.userId, users.id))
    .where(eq(gdprExportRequests.id, id))
    .limit(1);
  return result[0] ?? null;
}

export async function updateGdprExportOpened(id: string): Promise<void> {
  await db
    .update(gdprExportRequests)
    .set({ openedAt: sql`now()` })
    .where(eq(gdprExportRequests.id, id));
}

export async function updateGdprExportDownloaded(id: string): Promise<void> {
  await db
    .update(gdprExportRequests)
    .set({ downloadedAt: sql`now()` })
    .where(eq(gdprExportRequests.id, id));
}
