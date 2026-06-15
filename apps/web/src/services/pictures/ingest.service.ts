import 'server-only';

import discordLogger from '@/services/discordLogger.service';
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
  const [configError, config] = getConfig();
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
    await discordLogger(
      'Image processing failed',
      `Image processing failed for submission with key \`${image_key}\` (reason: ${failure_reason ?? 'unknown'})`,
    );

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
    await discordLogger(
      'NSFW detected',
      `NSFW has been detected on [submission](${config.NEXT_PUBLIC_BASE_URL}/picture/preview/${picture.previewUuid}), moderator action required`,
    );
  }

  await updatePictureOnIngest(
    image_key,
    inappropriate_detected,
    accent_color,
    blurhash,
  );

  await sendDiscordMessage({ type: 'queue_create', pictureId: picture.id });

  await discordLogger(
    'Submission processed',
    `[Submission](${config.NEXT_PUBLIC_BASE_URL}/picture/preview/${picture.previewUuid}) has been processed and has entered the queue`,
  );

  return ok(undefined);
}
