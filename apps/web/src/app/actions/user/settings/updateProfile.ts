'use server';

import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import { z } from 'zod';
import pgConnect from '@/lib/db/pgConnect';
import handleValidationError from '@/lib/utils/handleValidationError';
import {
  createErrorResponse,
  createResponse,
} from '@/lib/utils/createResponse';
import { s3Delete } from '@/lib/imageProcessing/s3Operations';
import { Area } from 'react-easy-crop';
import { sessionUserIsActive } from '@/lib/services/auth/authPredicates';
import { headers } from 'next/headers';
import { requestInfo } from '@/lib/services/requestInfo';
import discordLogger from '@/lib/services/discordLogger';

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
    pfpCrop,
    removePfp,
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
    if (pfpCrop) {
      await discordLogger(
        'Profile picture updated',
        `[${user.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${user.username}) updated their profile picture`,
      );
    }

    if (removePfp) {
      // set pfp to null in the database
      await client.query(
        `UPDATE users SET pfp = null, pfp_preview_hash = null WHERE id = $1`,
        [user.id],
      );
    }

    if (bannerMode === 'image' && bannerCrop) {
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
