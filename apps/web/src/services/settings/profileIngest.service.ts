import 'server-only';

import discordLogger from '@/services/discordLogger.service';
import { addEvent } from '@/services/securityEvents.service';
import { ok } from '@/lib/utils/result';
import {
  updateUserPfpIngested,
  updateUserBannerIngested,
} from '@/db/queries/users';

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

  const userId = parseInt(user_id, 10);

  if (image_type === 'avatar') {
    await updateUserPfpIngested(userId, image_key, blurhash, 2);
  } else if (image_type === 'banner') {
    await updateUserBannerIngested(userId, image_key, blurhash, 2);
  }

  await discordLogger(
    'Profile image updated',
    `User \`${user_id}\` updated their ${image_type} (key: \`${image_key}\`)`,
  );

  return ok(undefined);
}
