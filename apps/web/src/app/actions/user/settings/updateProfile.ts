'use server';

import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import { z } from 'zod';
import pgConnect from '@/lib/db/pgConnect';
import { File } from 'buffer';
import handleValidationError from '@/lib/utils/handleValidationError';
import { PoolClient } from 'pg';
import SessionUser from '@/types/SessionUser';
import {
  createErrorResponse,
  createResponse,
} from '@/lib/utils/createResponse';
import { s3Delete, s3Get, s3Upload } from '@/lib/imageProcessing/s3Operations';
import processImage from '@/lib/imageProcessing/processImage';
import { Area } from 'react-easy-crop';
import { sessionUserIsActive } from '@/lib/services/auth/authPredicates';
import { headers } from 'next/headers';
import { requestInfo } from '@/lib/services/requestInfo';
import discordLogger from '@/lib/services/discordLogger';

type ModerationContext = {
  userId: number;
  username: string;
  ip: string;
  location: string;
};

async function uploadBanner(
  file: Buffer,
  bannerCrop: Area,
  bannerUuid: string,
  user: SessionUser,
  client: PoolClient,
  context: ModerationContext,
) {
  const { fileBuffer, blurHash, inappropriateDetected } = await processImage(
    file,
    bannerCrop,
    {
      width: 3000,
      height: 1200,
    },
    {
      width: 750,
      height: 300,
    },
    context,
  );

  const rekognitionIgnore = (
    await client.query(`SELECT rekognition_ignore FROM users WHERE id = $1`, [
      user.id,
    ])
  ).rows[0].rekognition_ignore;

  if (!rekognitionIgnore && inappropriateDetected) {
    throw new Error('Error uploading image. Please contact support.');
  }

  await s3Upload(
    'simpictures-banner',
    `${bannerUuid}.jpg`,
    fileBuffer,
    'image/jpeg',
  );

  await s3Delete('simpictures-temp', bannerUuid);

  await s3Delete('simpictures-banner', `${user.banner}.jpg`);

  // set banner in database
  await client.query(
    `UPDATE users SET banner = $1, banner_preview_hash = $2 WHERE id = $3`,
    [bannerUuid, blurHash, user.id],
  );
}

async function uploadPfp(
  file: Buffer,
  pfpCrop: Area,
  pfpUuid: string,
  user: SessionUser,
  client: PoolClient,
  context: ModerationContext,
) {
  const { fileBuffer, blurHash, inappropriateDetected } = await processImage(
    file,
    pfpCrop,
    {
      width: 300,
      height: 300,
    },
    {
      width: 100,
      height: 100,
    },
    context,
  );

  const rekognitionIgnore = (
    await client.query(`SELECT rekognition_ignore FROM users WHERE id = $1`, [
      user.id,
    ])
  ).rows[0].rekognition_ignore;

  if (!rekognitionIgnore && inappropriateDetected) {
    throw new Error('Error uploading image. Please contact support.');
  }

  await s3Upload('simpictures-pfp', `${pfpUuid}.jpg`, fileBuffer, 'image/jpeg');

  await s3Delete('simpictures-pfp', `${user.pfp}.jpg`);

  // set pfp to newUuid in database
  await client.query(
    `UPDATE users SET pfp = $1, pfp_preview_hash = $2 WHERE id = $3`,
    [pfpUuid, blurHash, user.id],
  );

  await s3Delete('simpictures-temp', pfpUuid);
}

export type UpdateProfilePayload = {
  pfpUuid?: string;
  pfpCrop?: Area;
  removePfp?: boolean;
  bannerUuid?: string;
  bannerMode?: 'image' | 'color';
  bannerCrop?: Area;
  bannerColor?: string;
  quickBio: string;
  bio: string;
  homeAirportId: number | null;
};

const allowedFields = ['images', 'quickBio', 'bio', 'homeAirport'] as const; // preserves string literal types

export async function updateProfile(payload: UpdateProfilePayload) {
  const {
    pfpUuid,
    pfpCrop,
    removePfp,
    bannerUuid,
    bannerMode,
    bannerCrop,
    bannerColor,
    quickBio,
    bio,
    homeAirportId,
  } = payload;
  const client = await pgConnect();
  const user = await getSessionUser();
  const { ip, location } = requestInfo(await headers());

  if (!sessionUserIsActive(user)) {
    return createErrorResponse('Not enough permissions for this action');
  }

  try {
    if (pfpUuid) {
      const { buffer: fileBuffer, s3Object } = await s3Get(
        'simpictures-temp',
        pfpUuid,
      );

      const pfpImage = new File([new Uint8Array(fileBuffer)], pfpUuid, {
        type: s3Object.ContentType,
      });

      const pfpData = z.object({
        pfpCrop: z
          .object({
            width: z.number().positive(),
            height: z.number().positive(),
            x: z.number().nonnegative(),
            y: z.number().nonnegative(),
          })
          .refine((crop) => Math.abs(crop.width / crop.height - 1 / 1) < 0.1),
        pfp: z
          .any()
          .refine(
            (file: File) => file?.size <= 16777216,
            `Max image size is 16MB.`,
          )
          .refine(
            (file: File) =>
              ['image/jpeg', 'image/jpg', 'image/png'].includes(file?.type),
            'Only .jpg, .jpeg and .png formats are supported.',
          )
          .refine(async (file: File) => {
            const arrayBuffer = await file.arrayBuffer();
            const uint8Array = new Uint8Array(arrayBuffer);

            // JPEG (SOI marker): FF D8
            // PNG (IHDR marker): 89 50 4E 47
            const jpegHeader = [0xff, 0xd8];
            const pngHeader = [0x89, 0x50, 0x4e, 0x47];

            const isJpeg = jpegHeader.every(
              (byte, index) => uint8Array[index] === byte,
            );
            const isPng = pngHeader.every(
              (byte, index) => uint8Array[index] === byte,
            );

            return isJpeg || isPng;
          }, 'The file does not match the expected image format.'),
      });

      const pfpParse = await pfpData.safeParseAsync({
        pfpCrop: pfpCrop,
        pfp: pfpImage,
      });
      await s3Delete('simpictures-temp', pfpUuid);
      if (!pfpParse.success) {
        const message =
          pfpParse.error.issues[0]?.message ??
          'Error uploading profile picture.';
        return createErrorResponse(message);
      }
      await uploadPfp(
        fileBuffer,
        pfpParse.data.pfpCrop,
        pfpUuid,
        user,
        client,
        { userId: user.id, username: user.username, ip, location },
      );
      await discordLogger(
        'Profile picture updated',
        `[${user.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${user.username}) updated their profile picture`,
      );
    }

    if (removePfp) {
      // Remove image from database
      await s3Delete('simpictures-pfp', `${user.pfp}.jpg`);

      // set pfp to null in the database
      await client.query(
        `UPDATE users SET pfp = null, pfp_preview_hash = null WHERE id = $1`,
        [user.id],
      );
    }

    if (bannerMode === 'image' && bannerUuid) {
      const { buffer: fileBuffer, s3Object } = await s3Get(
        'simpictures-temp',
        bannerUuid,
      );
      const bannerImage = new File([new Uint8Array(fileBuffer)], bannerUuid, {
        type: s3Object.ContentType,
      });
      const bannerData = z.object({
        bannerCrop: z
          .object({
            width: z.number().positive(),
            height: z.number().positive(),
            x: z.number().nonnegative(),
            y: z.number().nonnegative(),
          })
          .refine((crop) => Math.abs(crop.width / crop.height - 5 / 2) < 0.1),
        banner: z
          .any()
          .refine(
            (file: File) => file?.size <= 16777216,
            `Max image size is 16MB.`,
          )
          .refine(
            (file: File) =>
              ['image/jpeg', 'image/jpg', 'image/png'].includes(file?.type),
            'Only .jpg, .jpeg and .png formats are supported.',
          )
          .refine(async (file: File) => {
            const arrayBuffer = await file.arrayBuffer();
            const uint8Array = new Uint8Array(arrayBuffer);

            // JPEG (SOI marker): FF D8
            // PNG (IHDR marker): 89 50 4E 47
            const jpegHeader = [0xff, 0xd8];
            const pngHeader = [0x89, 0x50, 0x4e, 0x47];

            const isJpeg = jpegHeader.every(
              (byte, index) => uint8Array[index] === byte,
            );
            const isPng = pngHeader.every(
              (byte, index) => uint8Array[index] === byte,
            );

            return isJpeg || isPng;
          }, 'The file does not match the expected image format.'),
      });
      const bannerParse = await bannerData.safeParseAsync({
        bannerCrop: bannerCrop,
        banner: bannerImage,
      });
      await s3Delete('simpictures-temp', bannerUuid);
      if (!bannerParse.success) {
        const message =
          bannerParse.error.issues[0]?.message ??
          'Error uploading banner image.';
        return createErrorResponse(message);
      }
      await uploadBanner(
        fileBuffer,
        bannerParse.data.bannerCrop,
        bannerUuid,
        user,
        client,
        { userId: user.id, username: user.username, ip, location },
      );
      await discordLogger(
        'Profile banner updated',
        `[${user.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${user.username}) updated their profile banner`,
      );
    } else if (bannerMode === 'color' && bannerColor !== user.banner) {
      await s3Delete('simpictures-banner', `${user.banner}.jpg`);
      await client.query(
        `UPDATE users SET banner = $1, banner_preview_hash = null WHERE id = $2`,
        [bannerColor, user.id],
      );
    }

    const Data = z.object({
      quickBio: z
        .string()
        .max(50, { message: 'Quick bio must be 50 or less characters long' }),
      bio: z
        .string()
        .max(500, { message: 'Bio must 500 or less characters long' }),
      homeAirport: z.number().nullable(),
    });

    const parseResult = Data.safeParse({
      quickBio: quickBio,
      bio: bio,
      homeAirport: homeAirportId,
    });

    if (!parseResult.success) {
      const { root, fieldErrors } = handleValidationError(
        parseResult.error,
        allowedFields,
      );
      return createErrorResponse(root, fieldErrors);
    }

    // saving to database
    await client.query(
      `UPDATE users SET quick_bio = $1, bio = $2, home_airport_id = $3, last_modified = now() WHERE id = $4`,
      [quickBio, bio, homeAirportId, user.id],
    );

    await discordLogger(
      'Profile updated',
      `[${user.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${user.username}) updated their profile`,
    );
    return createResponse(undefined, 'Successfully updated profile');
  } catch (err: unknown) {
    console.log(err);
    return createErrorResponse('Unexpected error');
  }
}
