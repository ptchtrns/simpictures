import 'server-only';

import { GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { ok, err } from '@/lib/utils/result';
import { getS3Client } from '@/services/s3.service';
import { selectPictureById } from '@/db/queries/pictures';
import { sessionUserIsStaff } from '@/lib/utils/authPredicates';
import type { SessionUserRow } from '@/db/queries/sessions';

const PROCESSED_BUCKET = 'simpictures-processed';
// Short-lived: the client fetches this and uses it immediately, no reason to
// keep a signed link valid any longer than that.
const DOWNLOAD_URL_TTL_SECONDS = 5 * 60;

export async function getPictureDownloadUrl(id: number, user: SessionUserRow) {
  const picture = await selectPictureById(id);
  if (!picture) return err({ reason: 'PictureNotFound' as const });

  // Full-size originals are only for the author and staff, everyone else
  // gets the sized, watermarked copies served from the public CDN paths.
  if (picture.userId !== user.id && !sessionUserIsStaff(user)) {
    return err({ reason: 'Forbidden' as const });
  }

  const url = await getSignedUrl(
    getS3Client(),
    new GetObjectCommand({
      Bucket: PROCESSED_BUCKET,
      Key: `pictures/v${picture.storageVersion}/${picture.image}.jpg`,
    }),
    { expiresIn: DOWNLOAD_URL_TTL_SECONDS },
  );

  return ok({ url });
}
