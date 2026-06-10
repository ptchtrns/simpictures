import 'server-only';

import pool from '@/lib/db/pool';
import discordLogger from '@/services/discordLogger.service';
import { requestPresignedUrl } from '@/services/presignedUrl.service';
import { s3Delete } from '@/services/s3.service';
import { ok, err } from '@/lib/utils/result';
import type { UpdateProfilePayload } from '@/schemas/settings.schema';
import type SessionUser from '@/types/SessionUser';

export async function updateProfile(
  payload: UpdateProfilePayload,
  user: SessionUser,
) {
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
    await pool.query(
      `UPDATE users SET pfp = null, pfp_preview_hash = null WHERE id = $1`,
      [user.id],
    );

    await discordLogger(
      'Profile picture updated',
      `[${user.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${user.username}) updated their profile picture`,
    );
  }

  if (removePfp) {
    await s3Delete('simpictures-pfp', `${user.pfp}.jpg`);
    await s3Delete('simpictures-processed', `avatars/v2/${user.pfp}.jpg`);
    await s3Delete('simpictures-cdn', `avatars/v2/${user.pfp}/full.jpg`);
    await s3Delete('simpictures-cdn', `avatars/v2/${user.pfp}/small.webp`);
    await pool.query(
      `UPDATE users SET pfp = null, pfp_preview_hash = null WHERE id = $1`,
      [user.id],
    );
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
    await pool.query(
      `UPDATE users SET banner = $1, banner_preview_hash = null WHERE id = $2`,
      [bannerColor, user.id],
    );

    await discordLogger(
      'Profile banner updated',
      `[${user.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${user.username}) updated their profile banner`,
    );
  } else if (bannerMode === 'color' && bannerColor !== user.banner) {
    await s3Delete('simpictures-banner', `${user.banner}.jpg`);
    await s3Delete('simpictures-processed', `banners/v2/${user.banner}.jpg`);
    await s3Delete('simpictures-cdn', `banners/v2/${user.banner}/full.jpg`);
    await s3Delete('simpictures-cdn', `banners/v2/${user.banner}/small.webp`);
    await pool.query(
      `UPDATE users SET banner = $1, banner_preview_hash = null WHERE id = $2`,
      [bannerColor, user.id],
    );
  }

  await pool.query(
    `UPDATE users SET quick_bio = $1, bio = $2, home_airport_id = $3, last_modified = now() WHERE id = $4`,
    [quickBio, bio, homeAirport, user.id],
  );

  await discordLogger(
    'Profile updated',
    `[${user.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${user.username}) updated their profile`,
  );

  return ok({ pfpPresignData, bannerPresignData });
}
