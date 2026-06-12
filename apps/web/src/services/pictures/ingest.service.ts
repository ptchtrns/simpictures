import 'server-only';

import discordLogger from '@/services/discordLogger.service';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import { addEvent } from '@/services/securityEvents.service';
import { ok, err } from '@/lib/utils/result';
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
      userId: picture.user_id,
      resultCode: 'nsfw_detected',
    });
    await discordLogger(
      'NSFW detected',
      `NSFW has been detected on [submission](${process.env.NEXT_PUBLIC_BASE_URL}/picture/preview/${picture.preview_uuid}), moderator action required`,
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
    `[Submission](${process.env.NEXT_PUBLIC_BASE_URL}/picture/preview/${picture.preview_uuid}) has been processed and has entered the queue`,
  );

  return ok(undefined);
}
