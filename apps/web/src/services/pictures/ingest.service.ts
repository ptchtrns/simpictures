import 'server-only';

import auditLogger from '@/services/auditLogger.service';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import { addEvent } from '@/services/securityEvents.service';
import { ok, err } from '@/lib/utils/result';
import { getConfig } from '@/lib/config';
import {
  selectPictureForIngest,
  updatePictureOnProcessingFailed,
  updatePictureOnIngest,
} from '@/db/queries/pictures';

type IngestPicturePayload = {
  image_key: string;
  blurhash: string;
  inappropriate_detected: boolean;
  accent_color: string;
  processing_failed: boolean;
  failure_reason?: string;
};

export async function ingestPicture(payload: IngestPicturePayload) {
  const [configError] = getConfig();
  if (configError) return err({ reason: 'Config' as const });

  const {
    image_key,
    blurhash,
    inappropriate_detected,
    accent_color,
    processing_failed,
    failure_reason,
  } = payload;

  const picture = await selectPictureForIngest(image_key);

  if (!picture) return err({ reason: 'PictureNotFound' as const });

  if (processing_failed) {
    const message =
      failure_reason === 'invalid_format'
        ? 'Image format not supported. Please upload a JPEG or PNG.'
        : 'Image processing failed. Please try resubmitting.';

    await updatePictureOnProcessingFailed(image_key, message);
    await auditLogger({
      action: 'picture.processing_failed',
      targetType: 'picture',
      targetId: picture.id,
      metadata: {
        authorId: picture.userId,
        previewUuid: picture.previewUuid,
        imageKey: image_key,
        failureReason: failure_reason ?? 'unknown',
      },
    });

    return ok(undefined);
  }

  if (inappropriate_detected) {
    await addEvent({
      type: 'nsfw_detected',
      successful: true,
      ip: 'system',
      location: 'system',
      userId: picture.userId,
      resultCode: 'nsfw_detected',
    });
    await auditLogger({
      action: 'picture.nsfw_detected',
      targetType: 'picture',
      targetId: picture.id,
      metadata: {
        authorId: picture.userId,
        previewUuid: picture.previewUuid,
      },
    });
  }

  await updatePictureOnIngest(
    image_key,
    inappropriate_detected,
    accent_color,
    blurhash,
  );

  await sendDiscordMessage({ type: 'queue_create', pictureId: picture.id });

  await auditLogger({
    action: 'picture.processed',
    targetType: 'picture',
    targetId: picture.id,
    metadata: {
      authorId: picture.userId,
      previewUuid: picture.previewUuid,
    },
  });

  return ok(undefined);
}
