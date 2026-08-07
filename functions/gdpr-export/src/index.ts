import { eq, sql } from 'drizzle-orm';
import { createDb, gdprExportRequests } from '@simpictures/db';
import type { GdprExportPayload } from './types';
import { getConfig } from './config';
import { queryUserData } from './queries';
import { buildArchive } from './buildArchive';
import { notifyIngest } from './notifyIngest';

export const EXPORTS_BUCKET = 'simpictures-gdpr-exports';

export const handler = async (event: GdprExportPayload): Promise<void> => {
  const { request_id: requestId, environment } = event;
  if (!requestId) throw new Error('Missing request_id in payload');

  const config = await getConfig();
  const db = createDb(config.databaseUrl);

  try {
    const rows = await db
      .select({
        userId: gdprExportRequests.userId,
        completedAt: gdprExportRequests.completedAt,
      })
      .from(gdprExportRequests)
      .where(eq(gdprExportRequests.id, requestId));
    if (rows.length === 0) {
      throw new Error(`GDPR export request ${requestId} not found`);
    }
    if (rows[0].completedAt) {
      console.log(`Request ${requestId} already completed, skipping`);
      return;
    }
    const userId = rows[0].userId;

    console.log(`Building GDPR export ${requestId} for user ${userId}`);

    const data = await queryUserData(db, userId);
    await buildArchive(data, EXPORTS_BUCKET, `${requestId}.zip`);

    await db
      .update(gdprExportRequests)
      .set({ completedAt: sql`now()` })
      .where(eq(gdprExportRequests.id, requestId));

    await notifyIngest({ request_id: requestId }, environment);

    console.log(`GDPR export ${requestId} complete`);
  } catch (error) {
    await notifyIngest(
      {
        request_id: requestId,
        processing_failed: true,
        failure_reason: (error as Error).message,
      },
      environment,
    ).catch((notifyError) =>
      console.error('Failed to notify ingest about failure:', notifyError),
    );
    throw error;
  } finally {
    await db.$client.end();
  }
};
