import 'server-only';

import auditLogger from '@/services/auditLogger.service';
import { addEvent } from '@/services/securityEvents.service';
import { deleteProfileImageObjects } from '@/services/settings/profileImageObjects';
import { ok } from '@/lib/utils/result';
import { isHexColor } from '@/lib/utils/isHexColor';
import {
  selectUserImageState,
  updateUserPfpIngested,
  updateUserBannerIngested,
  updateUserImagePendingCleared,
} from '@/db/queries/users';

type ProfileIngestPayload = {
  image_key: string;
  blurhash: string;
  inappropriate_detected: boolean;
  image_type: string;
  // Absent when the lambda failed before it could read the object's metadata.
  user_id?: string;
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

  if (image_type !== 'avatar' && image_type !== 'banner') return ok(undefined);

  const imageType = image_type;
  const userId = parseInt(user_id ?? '', 10);

  if (!Number.isInteger(userId)) {
    if (processing_failed) {
      await auditLogger({
        action: 'user.image_processing_failed',
        targetType: 'user',
        targetId: null,
        metadata: {
          imageType: image_type,
          imageKey: image_key,
          failureReason: failure_reason ?? 'unknown',
        },
      });
    }
    return ok(undefined);
  }

  const imageState = await selectUserImageState(userId);
  if (!imageState) return ok(undefined);

  const pendingKey =
    imageType === 'avatar' ? imageState.pfpPending : imageState.bannerPending;

  /*
   * A run whose key is not the one the profile is waiting for has been
   * superseded by a later upload (or already handled). Its result must not
   * overwrite the newer one, and its objects are referenced by nothing, so
   * they are dropped instead.
   */
  if (pendingKey !== image_key) {
    if (!processing_failed) {
      await deleteProfileImageObjects(imageType, image_key, 2);
    }
    await auditLogger({
      action: 'user.image_ingest_superseded',
      targetType: 'user',
      targetId: userId,
      metadata: {
        imageType: image_type,
        imageKey: image_key,
        pendingKey: pendingKey ?? 'none',
      },
    });
    return ok(undefined);
  }

  if (processing_failed) {
    await updateUserImagePendingCleared(userId, imageType, 'failed');
    await auditLogger({
      action: 'user.image_processing_failed',
      targetType: 'user',
      targetId: userId,
      metadata: {
        imageType: image_type,
        imageKey: image_key,
        failureReason: failure_reason ?? 'unknown',
      },
    });
    return ok(undefined);
  }

  if (inappropriate_detected) {
    await updateUserImagePendingCleared(userId, imageType, 'rejected');
    await deleteProfileImageObjects(imageType, image_key, 2);
    await addEvent({
      type: 'nsfw_detected',
      successful: false,
      ip: 'system',
      location: 'system',
      userId,
      resultCode: 'nsfw_detected',
    });
    await auditLogger({
      action: 'user.image_nsfw_detected',
      targetType: 'user',
      targetId: userId,
      metadata: { imageType: image_type, imageKey: image_key },
    });
    return ok(undefined);
  }

  // The replacement is live from here on, so the objects it replaces can go.
  if (imageType === 'avatar') {
    await updateUserPfpIngested(userId, image_key, blurhash, 2);
    if (imageState.pfp && imageState.pfp !== image_key) {
      await deleteProfileImageObjects(
        'avatar',
        imageState.pfp,
        imageState.pfpStorageVersion,
      );
    }
  } else {
    await updateUserBannerIngested(userId, image_key, blurhash, 2);
    if (!isHexColor(imageState.banner) && imageState.banner !== image_key) {
      await deleteProfileImageObjects(
        'banner',
        imageState.banner,
        imageState.bannerStorageVersion,
      );
    }
  }

  await auditLogger({
    action: 'user.image_processed',
    targetType: 'user',
    targetId: userId,
    metadata: { imageType: image_type, imageKey: image_key },
  });

  return ok(undefined);
}
