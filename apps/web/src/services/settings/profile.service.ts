import 'server-only';

import discordLogger from '@/services/discordLogger.service';
import { requestPresignedUrl } from '@/services/presignedUrl.service';
import { s3Delete } from '@/services/s3.service';
import { ok, err } from '@/lib/utils/result';
import { getConfig } from '@/lib/config';
import type { UpdateProfilePayload } from '@/schemas/settings.schema';
import type SessionUser from '@/types/SessionUser';
import {
  updateUserPfpCleared,
  updateUserBanner,
  updateUserProfile,
} from '@/db/queries/users';

export async function updateProfile(
  payload: UpdateProfilePayload,
  user: SessionUser,
) {
  const [configError, config] = getConfig();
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
    });
    if (presignErr) return err({ reason: 'PresignedUrl' as const });

    console.log(
      'An avatar is being uploaded. To invoke image optimization lambda function, you can use the following command:',
      `pnpm -- --filter image-process invoke --key avatars/v2/${presign.uuid}.jpg`,
    );

    pfpPresignData = presign;

    await s3Delete('simpictures-pfp', `${user.pfp}.jpg`);
    await s3Delete('simpictures-processed', `avatars/v2/${user.pfp}.jpg`);
    await s3Delete('simpictures-cdn', `avatars/v2/${user.pfp}/full.jpg`);
    await s3Delete('simpictures-cdn', `avatars/v2/${user.pfp}/small.webp`);
    await updateUserPfpCleared(user.id);

    await discordLogger(
      'Profile picture updated',
      `[${user.username}](${config.NEXT_PUBLIC_BASE_URL}/member/${user.username}) updated their profile picture`,
    );
  }

  if (removePfp) {
    await s3Delete('simpictures-pfp', `${user.pfp}.jpg`);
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
    });
    if (presignErr) return err({ reason: 'PresignedUrl' as const });

    console.log(
      'A banner is being uploaded. To invoke image optimization lambda function, you can use the following command:',
      `pnpm -- --filter image-process invoke --key banners/v2/${presignData.uuid}.jpg`,
    );

    bannerPresignData = presignData;

    await s3Delete('simpictures-banner', `${user.banner}.jpg`);
    await s3Delete('simpictures-processed', `banners/v2/${user.banner}.jpg`);
    await s3Delete('simpictures-cdn', `banners/v2/${user.banner}/full.jpg`);
    await s3Delete('simpictures-cdn', `banners/v2/${user.banner}/small.webp`);
    await updateUserBanner(user.id, bannerColor ?? user.banner);

    await discordLogger(
      'Profile banner updated',
      `[${user.username}](${config.NEXT_PUBLIC_BASE_URL}/member/${user.username}) updated their profile banner`,
    );
  } else if (bannerMode === 'color' && bannerColor !== user.banner) {
    await s3Delete('simpictures-banner', `${user.banner}.jpg`);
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

  await discordLogger(
    'Profile updated',
    `[${user.username}](${config.NEXT_PUBLIC_BASE_URL}/member/${user.username}) updated their profile`,
  );

  return ok({ pfpPresignData, bannerPresignData });
}
