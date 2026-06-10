import 'server-only';

import pool from '@/lib/db/pool';
import discordLogger from '@/services/discordLogger.service';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import { addEvent } from '@/services/securityEvents.service';
import { ok, err } from '@/lib/utils/result';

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

  const queryResult = (
    await pool.query(
      `SELECT id, preview_uuid, user_id FROM pictures WHERE image = $1`,
      [image_key],
    )
  ).rows[0];

  if (!queryResult) return err({ reason: 'PictureNotFound' as const });

  if (processing_failed) {
    const message =
      failure_reason === 'invalid_format'
        ? 'Image format not supported. Please upload a JPEG or PNG.'
        : 'Image processing failed. Please try resubmitting.';

    await pool.query(
      `UPDATE pictures SET moderation_status = 'rejected', moderation_message = $1 WHERE image = $2`,
      [message, image_key],
    );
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
      userId: queryResult.user_id,
      resultCode: 'nsfw_detected',
    });
    await discordLogger(
      'NSFW detected',
      `NSFW has been detected on [submission](${process.env.NEXT_PUBLIC_BASE_URL}/picture/preview/${queryResult.preview_uuid}), moderator action required`,
    );
  }

  await pool.query(
    `UPDATE pictures SET
     moderation_status = 'queued',
     inappropriate_detected = $1,
     accent_color = $2,
     preview_hash = $3
     WHERE image = $4`,
    [inappropriate_detected, accent_color, blurhash, image_key],
  );

  await sendDiscordMessage({ type: 'queue_create', pictureId: queryResult.id });

  await discordLogger(
    'Submission processed',
    `[Submission](${process.env.NEXT_PUBLIC_BASE_URL}/picture/preview/${queryResult.preview_uuid}) has been processed and has entered the queue`,
  );

  return ok(undefined);
}
