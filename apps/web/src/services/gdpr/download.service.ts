import 'server-only';

import bcrypt from 'bcryptjs';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { ok, err } from '@/lib/utils/result';
import { getS3Client } from '@/services/s3.service';
import {
  selectGdprExportRequestWithUser,
  updateGdprExportDownloaded,
  updateGdprExportOpened,
} from '@/db/queries/gdprExportRequests';

export const GDPR_EXPORTS_BUCKET = 'simpictures-gdpr-exports';
const DOWNLOAD_URL_TTL_SECONDS = 60 * 60;
// Grace period after the first open during which the user may come back and
// request the download link again (e.g. after a dropped connection).
const REOPEN_WINDOW_MS = 24 * 60 * 60 * 1000;

export async function requestGdprDownload(key: string, password: string) {
  const request = await selectGdprExportRequestWithUser(key);
  if (!request) return err({ reason: 'RequestNotFound' as const });

  if (new Date(request.expiresAt).getTime() < Date.now()) {
    return err({ reason: 'Expired' as const, userId: request.userId });
  }
  if (!request.completedAt) {
    return err({ reason: 'NotReady' as const, userId: request.userId });
  }
  if (
    request.openedAt &&
    Date.now() - new Date(request.openedAt).getTime() > REOPEN_WINDOW_MS
  ) {
    return err({
      reason: 'AlreadyDownloaded' as const,
      userId: request.userId,
    });
  }

  const passwordMatches = await bcrypt.compare(password, request.password);
  if (!passwordMatches) {
    return err({ reason: 'InvalidPassword' as const, userId: request.userId });
  }

  if (!request.openedAt) await updateGdprExportOpened(request.id);
  await updateGdprExportDownloaded(request.id);

  const url = await getSignedUrl(
    getS3Client(),
    new GetObjectCommand({
      Bucket: GDPR_EXPORTS_BUCKET,
      Key: `${request.id}.zip`,
      ResponseContentDisposition: `attachment; filename="simpictures-data-export.zip"`,
    }),
    { expiresIn: DOWNLOAD_URL_TTL_SECONDS },
  );

  return ok({ url, userId: request.userId, username: request.username });
}
