import { getSessionUser } from '@/services/auth/getSessionUser';
import { z } from 'zod';
import pool from '@/lib/db/pool';
import handleValidationError from '@/lib/utils/handleValidationError';
import { ApiResponse } from '@/app/types/response';
import { s3Delete } from '@/services/s3.service';
import { sessionUserIsActive } from '@/lib/utils/authPredicates';
import discordLogger from '@/services/discordLogger.service';
import { requestPresignedUrl } from '@/services/presignedUrl.service';
import { NextRequest, NextResponse } from 'next/server';
import { UpdateProfilePayload } from '@/app/types/request';

const allowedFields = ['images', 'quickBio', 'bio', 'homeAirport'] as const;

export async function POST(request: NextRequest) {
  const user = await getSessionUser();

  if (!sessionUserIsActive(user)) {
    return NextResponse.json(
      {
        message: 'Not enough permissions for this action',
      } satisfies ApiResponse,
      { status: 403 },
    );
  }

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
    homeAirportId,
  }: UpdateProfilePayload = await request.json();

  let pfpPresignData, bannerPresignData;

  try {
    const Data = z
      .object({
        quickBio: z
          .string()
          .max(50, { message: 'Quick bio must be 50 or less characters long' }),
        bio: z
          .string()
          .max(500, { message: 'Bio must 500 or less characters long' }),
        homeAirport: z.number().nullable(),
        pfpCrop: z
          .object({
            width: z.number().positive(),
            height: z.number().positive(),
            x: z.number().nonnegative(),
            y: z.number().nonnegative(),
          })
          .refine((crop) => Math.abs(crop.width / crop.height - 1 / 1) < 0.01, {
            message: 'Crop ratio is not allowed.',
          })
          .nullish(),
        pfpMimeType: z
          .enum(['image/jpeg', 'image/png'], {
            message: 'Only JPG and PNG files are allowed',
          })
          .nullish(),
        bannerCrop: z
          .object({
            width: z.number().positive(),
            height: z.number().positive(),
            x: z.number().nonnegative(),
            y: z.number().nonnegative(),
          })
          .refine((crop) => Math.abs(crop.width / crop.height - 5 / 2) < 0.01, {
            message: 'Crop ratio is not allowed.',
          })
          .nullish(),
        bannerMimeType: z
          .enum(['image/jpeg', 'image/png'], {
            message: 'Only JPG and PNG files are allowed',
          })
          .nullish(),
      })
      .superRefine((data, ctx) => {
        if (!!data.bannerCrop !== !!data.bannerMimeType) {
          ctx.addIssue({
            code: 'custom',
            message: 'bannerCrop and bannerMimeType must be provided together',
            path: [data.bannerCrop ? 'bannerMimeType' : 'bannerCrop'],
          });
        }
        if (!!data.pfpCrop !== !!data.pfpMimeType) {
          ctx.addIssue({
            code: 'custom',
            message: 'pfpCrop and pfpMimeType must be provided together',
            path: [data.pfpCrop ? 'pfpMimeType' : 'pfpCrop'],
          });
        }
      });

    const parseResult = Data.safeParse({
      quickBio,
      bio,
      homeAirport: homeAirportId,
      pfpCrop,
      pfpMimeType,
      bannerCrop,
      bannerMimeType,
    });

    if (!parseResult.success) {
      const { root, fieldErrors } = handleValidationError(
        parseResult.error,
        allowedFields,
      );
      console.log(parseResult.error);
      return NextResponse.json(
        { message: root, fieldErrors } satisfies ApiResponse,
        {
          status: 400,
        },
      );
    }

    if (pfpCrop && pfpMimeType) {
      try {
        pfpPresignData = await requestPresignedUrl({
          imageMimeType: pfpMimeType,
          crop: pfpCrop,
          imageType: 'avatar',
        });
      } catch (err) {
        return NextResponse.json(
          {
            message:
              err instanceof Error ? err.message : 'Error uploading picture',
          } satisfies ApiResponse,
          { status: 400 },
        );
      }

      console.log(
        'An avatar is being uploaded. To invoke image optimization lambda function, you can use the following command:',
        `pnpm -- --filter image-process invoke --key avatars/v2/${pfpPresignData.uuid}.jpg`,
      );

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
      try {
        bannerPresignData = await requestPresignedUrl({
          imageMimeType: bannerMimeType,
          crop: bannerCrop,
          imageType: 'banner',
        });
      } catch (err) {
        return NextResponse.json(
          {
            message:
              err instanceof Error ? err.message : 'Error uploading picture',
          } satisfies ApiResponse,
          { status: 400 },
        );
      }

      console.log(
        'A banner is being uploaded. To invoke image optimization lambda function, you can use the following command:',
        `pnpm -- --filter image-process invoke --key banners/v2/${bannerPresignData.uuid}.jpg`,
      );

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
      [quickBio, bio, homeAirportId, user.id],
    );

    await discordLogger(
      'Profile updated',
      `[${user.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${user.username}) updated their profile`,
    );

    return NextResponse.json({
      data: { pfpPresignData, bannerPresignData },
      message: 'Successfully updated profile',
    } satisfies ApiResponse);
  } catch (err: unknown) {
    console.log(err);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
