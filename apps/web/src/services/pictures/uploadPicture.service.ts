import 'server-only';

import auditLogger from '@/services/auditLogger.service';
import { requestPresignedUrl } from '@/services/presignedUrl.service';
import { PictureUploadPayload } from '@/schemas/pictureUpload.schema';
import type { SessionUserRow } from '@/db/queries/sessions';
import { ok, err } from '@/lib/utils/result';
import { getConfig } from '@/lib/config';
import { insertPicture } from '@/db/queries/pictures';
import { selectUserSubmissionQuota } from '@/db/queries/users';

export async function uploadPicture(
  payload: PictureUploadPayload,
  user: SessionUserRow,
  requestMeta: { ip: string; location: string },
) {
  const [configError] = getConfig();
  if (configError) return err({ reason: 'Config' as const });

  const { imageMimeType, aspectRatio, crop } = payload;

  const quota = await selectUserSubmissionQuota(user.id);
  if (!quota || quota.limit == null || quota.current >= quota.limit) {
    return err({ reason: 'Quota' as const });
  }

  const [presignedError, presignedData] = await requestPresignedUrl({
    imageMimeType,
    crop,
    imageType: 'picture',
    user,
    ip: requestMeta.ip,
    location: requestMeta.location,
  });

  if (presignedError) {
    if (presignedError.reason === 'UploadQuota') return err(presignedError);
    return err({ reason: 'PresignedUrl' as const });
  }

  const { uuid: imageUuid, presignedUrl, fields } = presignedData;

  console.log(
    'A picture is being uploaded. To invoke image processing lambda function, you can use the following command:',
    `pnpm --filter image-process invoke --key pictures/v2/${imageUuid}.jpg`,
  );

  const picture = await insertPicture({
    userId: user.id,
    image: imageUuid,
    storageVersion: 2,
    status: 'processing',
    aspectRatio: aspectRatio ?? null,
    description: '',
    // No default: the author picks a license in the metadata form, and queue
    // submission won't validate until they do. Seeding one here would make
    // 'All Rights Reserved' a silent opt-in nobody chose.
    license: null,
  });

  await auditLogger({
    action: 'picture.upload',
    targetType: 'picture',
    targetId: picture.id,
    actorId: user.id,
    metadata: {
      authorId: user.id,
      authorUsername: user.username,
      previewUuid: picture.previewUuid as string,
    },
  });

  return ok({
    previewUuid: picture.previewUuid as string,
    presignedUrl,
    fields,
  });
}
