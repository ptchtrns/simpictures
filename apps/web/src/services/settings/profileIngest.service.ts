import 'server-only';

import auditLogger from '@/services/auditLogger.service';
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
    await auditLogger({
      action: 'user.image_processing_failed',
      targetType: 'user',
      targetId: user_id,
      metadata: {
        imageType: image_type,
        imageKey: image_key,
        failureReason: failure_reason ?? 'unknown',
      },
    });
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
    await auditLogger({
      action: 'user.image_nsfw_detected',
      targetType: 'user',
      targetId: user_id,
      metadata: { imageType: image_type, imageKey: image_key },
    });
    return ok(undefined);
  }

  const userId = parseInt(user_id, 10);

  if (image_type === 'avatar') {
    await updateUserPfpIngested(userId, image_key, blurhash, 2);
  } else if (image_type === 'banner') {
    await updateUserBannerIngested(userId, image_key, blurhash, 2);
  }

  await auditLogger({
    action: 'user.image_processed',
    targetType: 'user',
    targetId: userId,
    metadata: { imageType: image_type, imageKey: image_key },
  });

  return ok(undefined);
}
