import 'server-only';

import { GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { ok, err } from '@/lib/utils/result';
import { getS3Client } from '@/services/s3.service';
import { selectPictureById } from '@/db/queries/pictures';

const CDN_BUCKET = 'simpictures-cdn';
// Short-lived: the client fetches this and uses it immediately, no reason to
// keep a signed link valid any longer than that.
const DOWNLOAD_URL_TTL_SECONDS = 5 * 60;

export async function getPictureDownloadUrl(id: number) {
  const picture = await selectPictureById(id);
  if (!picture) return err({ reason: 'PictureNotFound' as const });

  const url = await getSignedUrl(
    getS3Client(),
    new GetObjectCommand({
      Bucket: CDN_BUCKET,
      Key: `pictures/v${picture.storageVersion}/${picture.image}/full.jpg`,
    }),
    { expiresIn: DOWNLOAD_URL_TTL_SECONDS },
  );

  return ok({ url });
}
