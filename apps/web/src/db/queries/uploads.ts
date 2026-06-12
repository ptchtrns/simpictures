import 'server-only';

import { and, eq, gte, sql } from 'drizzle-orm';

import { db } from '../index';
import { uploadLog } from '../schema';

export async function selectUploadCountToday(
  userId: number,
  startOfDay: Date,
): Promise<number> {
  const result = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(uploadLog)
    .where(
      and(
        eq(uploadLog.userId, userId),
        gte(uploadLog.createdAt, startOfDay.toISOString()),
      ),
    );
  return Number(result[0]?.count ?? 0);
}

export async function insertUploadLog(userId: number): Promise<void> {
  await db.insert(uploadLog).values({ userId });
}
