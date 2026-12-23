import 'server-only';

import auditLogger from '@/services/auditLogger.service';
import { requestPresignedUrl } from '@/services/presignedUrl.service';
import { deleteProfileImageObjects } from '@/services/settings/profileImageObjects';
import { ok, err } from '@/lib/utils/result';
import { getConfig } from '@/lib/config';
import { isHexColor } from '@/lib/utils/isHexColor';
import type { UpdateProfilePayload } from '@/schemas/settings.schema';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  updateUserPfpCleared,
  updateUserBanner,
  updateUserImagePending,
  updateUserImagePendingCleared,
  updateUserProfile,
} from '@/db/queries/users';

export async function updateProfile(
  payload: UpdateProfilePayload,
  user: SessionUserRow,
  requestMeta: { ip: string; location: string },
) {
  const [configError] = getConfig();
  if (configError) return err({ reason: 'Config' as const });

  const {
    pfpCrop,
    pfpMimeType,
    removePfp,
    bannerMode,
    bannerCrop,
    bannerColor,
    bannerMimeType,
    cancelPfpUpload,
    cancelBannerUpload,
    quickBio,
    bio,
    homeAirport,
  } = payload;

  /*
   * Dropping the pending key is enough to cancel: the upload it belongs to is
   * rejected as superseded whenever it turns up, and the live image was never
   * touched in the first place. Skipped when the same request also starts a new
   * upload of that type, which supersedes it anyway.
   */
  if (cancelPfpUpload && !pfpCrop) {
    await updateUserImagePendingCleared(user.id, 'avatar', 'ready');
  }
  if (cancelBannerUpload && !bannerCrop) {
    await updateUserImagePendingCleared(user.id, 'banner', 'ready');
  }

  let pfpPresignData:
    | { uuid: string; presignedUrl: string; fields: Record<string, string> }
    | undefined;
  let bannerPresignData:
    | { uuid: string; presignedUrl: string; fields: Record<string, string> }
    | undefined;

  if (pfpCrop && pfpMimeType) {
    const [presignErr, presign] = await requestPresignedUrl({
      imageMimeType: pfpMimeType,
      crop: pfpCrop,
      imageType: 'avatar',
      user,
      ip: requestMeta.ip,
      location: requestMeta.location,
    });
    if (presignErr) {
      if (presignErr.reason === 'UploadQuota') return err(presignErr);
      return err({ reason: 'PresignedUrl' as const });
    }

    console.log(
      'An avatar is being uploaded. To invoke image optimization lambda function, you can use the following command:',
      `pnpm --filter image-process invoke --key avatars/v2/${presign.uuid}.jpg`,
    );

    pfpPresignData = presign;

    // The current avatar stays live and stays in S3. The ingest swaps it for
    // this key and deletes the old objects only once the new ones exist.
    await updateUserImagePending(user.id, 'avatar', presign.uuid);

    await auditLogger({
      action: 'user.pfp_update',
      targetType: 'user',
      targetId: user.id,
      actorId: user.id,
      metadata: { username: user.username },
    });
  }

  if (removePfp) {
    if (user.pfp) {
      await deleteProfileImageObjects(
        'avatar',
        user.pfp,
        user.pfpStorageVersion,
      );
    }
    await updateUserPfpCleared(user.id);
  }

  if (bannerMode === 'image' && bannerCrop && bannerMimeType) {
    const [presignErr, presignData] = await requestPresignedUrl({
      imageMimeType: bannerMimeType,
      crop: bannerCrop,
      imageType: 'banner',
      user,
      ip: requestMeta.ip,
      location: requestMeta.location,
    });
    if (presignErr) {
      if (presignErr.reason === 'UploadQuota') return err(presignErr);
      return err({ reason: 'PresignedUrl' as const });
    }

    console.log(
      'A banner is being uploaded. To invoke image optimization lambda function, you can use the following command:',
      `pnpm --filter image-process invoke --key banners/v2/${presignData.uuid}.jpg`,
    );

    bannerPresignData = presignData;

    // As with the avatar, the banner in use is left untouched until the
    // processed replacement is actually there.
    await updateUserImagePending(user.id, 'banner', presignData.uuid);

    await auditLogger({
      action: 'user.banner_update',
      targetType: 'user',
      targetId: user.id,
      actorId: user.id,
      metadata: { username: user.username },
    });
  } else if (
    bannerMode === 'color' &&
    bannerColor &&
    bannerColor !== user.banner
  ) {
    if (!isHexColor(user.banner)) {
      await deleteProfileImageObjects(
        'banner',
        user.banner,
        user.bannerStorageVersion,
      );
    }
    await updateUserBanner(user.id, bannerColor);
  }

  await updateUserProfile(
    user.id,
    quickBio ?? '',
    bio ?? '',
    homeAirport ?? null,
  );

  await auditLogger({
    action: 'user.profile_update',
    targetType: 'user',
    targetId: user.id,
    actorId: user.id,
    metadata: { username: user.username },
  });

  return ok({ pfpPresignData, bannerPresignData });
}
