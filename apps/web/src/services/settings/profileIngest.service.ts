import 'server-only';

import pool from '@/lib/db/pool';
import discordLogger from '@/services/discordLogger.service';
import { addEvent } from '@/services/securityEvents.service';
import { ok } from '@/lib/utils/result';

type ProfileIngestPayload = {
  image_key: string;
  blurhash: string;
  inappropriate_detected: boolean;
  image_type: string;
  user_id: string;
  processing_failed: boolean;
  failure_reason?: string;
};

export async function ingestProfileImage(payload: ProfileIngestPayload) {
  const {
    image_key,
    blurhash,
    inappropriate_detected,
    image_type,
    user_id,
    processing_failed,
    failure_reason,
  } = payload;

  if (processing_failed) {
    await discordLogger(
      'Profile image processing failed',
      `Profile image processing failed for user \`${user_id}\`, key \`${image_key}\` (reason: ${failure_reason ?? 'unknown'})`,
    );
    return ok(undefined);
  }

  if (inappropriate_detected) {
    await addEvent({
      type: 'nsfw_detected',
      successful: false,
      ip: 'system',
      location: 'system',
      userId: parseInt(user_id, 10),
      resultCode: 'nsfw_detected',
    });
    await discordLogger(
      'NSFW detected on profile image',
      `NSFW content detected on ${image_type} upload for user \`${user_id}\`, key \`${image_key}\`. Image rejected.`,
    );
    return ok(undefined);
  }

  if (image_type === 'avatar') {
    await pool.query(
      `UPDATE users SET pfp = $1, pfp_preview_hash = $2, pfp_storage_version = $3 WHERE id = $4`,
      [image_key, blurhash, 2, user_id],
    );
  } else if (image_type === 'banner') {
    await pool.query(
      `UPDATE users SET banner = $1, banner_preview_hash = $2, banner_storage_version = $3 WHERE id = $4`,
      [image_key, blurhash, 2, user_id],
    );
  }

  await discordLogger(
    'Profile image updated',
    `User \`${user_id}\` updated their ${image_type} (key: \`${image_key}\`)`,
  );

  return ok(undefined);
}
