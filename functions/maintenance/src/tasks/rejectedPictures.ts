import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import { DeleteObjectsCommand } from '@aws-sdk/client-s3';
import {
  auditLog,
  pictureScreenings,
  pictures,
  reports,
} from '@simpictures/db';
import type { AuditAction, AuditMetadata } from '@simpictures/shared';
import { s3 } from '../s3';
import type { Task } from '../types';

const PROCESSED_BUCKET = 'simpictures-processed';
const CDN_BUCKET = 'simpictures-cdn';

// Three objects per picture, so this stays under the 1000-key DeleteObjects
// limit per bucket. A backlog drains over consecutive runs.
const BATCH_SIZE = 250;

async function deleteObjects(bucket: string, keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  const res = await s3.send(
    new DeleteObjectsCommand({
      Bucket: bucket,
      Delete: { Objects: keys.map((Key) => ({ Key })), Quiet: true },
    }),
  );
  if (res.Errors?.length) {
    const first = res.Errors[0];
    throw new Error(
      `DeleteObjects on ${bucket} failed for ${res.Errors.length} keys, first: ${first.Key} ${first.Code}`,
    );
  }
}

/*
 * Deletes pictures whose final rejection is older than 30 days, the window
 * the author has to read the reasons. `pictures` has no rejection timestamp,
 * so it comes from the latest final reject screening. Rejected pictures with
 * no such screening are left alone, and so are those with an open appeal
 * until an admin has decided on it.
 *
 * Files go first: if the run dies after that, the row is still there and the
 * next run retries (deleting a missing key is not an error). The row delete
 * cascades to likes, comments and votes, screenings stay with a null picture
 * for screener statistics. Rejection totals live in
 * users.rejected_photos_count and are unaffected.
 */
export const purgeRejectedPictures: Task = async ({ db }) => {
  const rejectedAt = sql`(
    SELECT max(${pictureScreenings.createdAt}) FROM ${pictureScreenings}
    WHERE ${pictureScreenings.pictureId} = ${pictures.id}
      AND ${pictureScreenings.action} = 'reject'
      AND ${pictureScreenings.final}
  )`;

  const hasOpenAppeal = sql`EXISTS (
    SELECT 1 FROM ${reports}
    WHERE ${reports.pictureId} = ${pictures.id}
      AND ${reports.kind} = 'rejection_appeal'
      AND ${reports.status} = 'open'
  )`;

  const rows = await db
    .select({
      id: pictures.id,
      userId: pictures.userId,
      image: pictures.image,
      storageVersion: pictures.storageVersion,
      previewUuid: pictures.previewUuid,
    })
    .from(pictures)
    .where(
      and(
        eq(pictures.status, 'rejected'),
        sql`${rejectedAt} < now() - interval '30 days'`,
        sql`NOT ${hasOpenAppeal}`,
      ),
    )
    .orderBy(asc(pictures.id))
    .limit(BATCH_SIZE);

  if (rows.length === 0) {
    console.log('No rejected pictures to purge');
    return;
  }

  const prefix = (row: (typeof rows)[number]) =>
    `pictures/v${row.storageVersion}/${row.image}`;

  await deleteObjects(
    PROCESSED_BUCKET,
    rows.map((row) => `${prefix(row)}.jpg`),
  );
  await deleteObjects(
    CDN_BUCKET,
    rows.flatMap((row) => [
      `${prefix(row)}/full.jpg`,
      `${prefix(row)}/small.webp`,
    ]),
  );

  await db.transaction(async (tx) => {
    await tx.delete(pictures).where(
      and(
        inArray(
          pictures.id,
          rows.map((row) => row.id),
        ),
        eq(pictures.status, 'rejected'),
      ),
    );
    await tx.insert(auditLog).values(
      rows.map((row) => ({
        actorId: null,
        action: 'picture.purge_rejected' satisfies AuditAction,
        targetType: 'picture',
        targetId: String(row.id),
        metadata: {
          authorId: row.userId,
          previewUuid: row.previewUuid,
        } satisfies AuditMetadata,
      })),
    );
  });

  console.log(`Purged ${rows.length} rejected pictures`);
};
