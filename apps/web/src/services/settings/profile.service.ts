import 'server-only';

import auditLogger from '@/services/auditLogger.service';
import { requestPresignedUrl } from '@/services/presignedUrl.service';
import { s3Delete } from '@/services/s3.service';
import { ok, err } from '@/lib/utils/result';
import { getConfig } from '@/lib/config';
import type { UpdateProfilePayload } from '@/schemas/settings.schema';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  updateUserPfpCleared,
  updateUserBanner,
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
    quickBio,
    bio,
    homeAirport,
  } = payload;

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

    await s3Delete('simpictures-processed', `avatars/v2/${user.pfp}.jpg`);
    await s3Delete('simpictures-cdn', `avatars/v2/${user.pfp}/full.jpg`);
    await s3Delete('simpictures-cdn', `avatars/v2/${user.pfp}/small.webp`);
    await updateUserPfpCleared(user.id);

    await auditLogger({
      action: 'user.pfp_update',
      targetType: 'user',
      targetId: user.id,
      actorId: user.id,
      metadata: { username: user.username },
    });
  }

  if (removePfp) {
    await s3Delete('simpictures-processed', `avatars/v2/${user.pfp}.jpg`);
    await s3Delete('simpictures-cdn', `avatars/v2/${user.pfp}/full.jpg`);
    await s3Delete('simpictures-cdn', `avatars/v2/${user.pfp}/small.webp`);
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

    await s3Delete('simpictures-processed', `banners/v2/${user.banner}.jpg`);
    await s3Delete('simpictures-cdn', `banners/v2/${user.banner}/full.jpg`);
    await s3Delete('simpictures-cdn', `banners/v2/${user.banner}/small.webp`);
    await updateUserBanner(user.id, bannerColor ?? user.banner);

    await auditLogger({
      action: 'user.banner_update',
      targetType: 'user',
      targetId: user.id,
      actorId: user.id,
      metadata: { username: user.username },
    });
  } else if (bannerMode === 'color' && bannerColor !== user.banner) {
    await s3Delete('simpictures-processed', `banners/v2/${user.banner}.jpg`);
    await s3Delete('simpictures-cdn', `banners/v2/${user.banner}/full.jpg`);
    await s3Delete('simpictures-cdn', `banners/v2/${user.banner}/small.webp`);
    await updateUserBanner(user.id, bannerColor ?? user.banner);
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
