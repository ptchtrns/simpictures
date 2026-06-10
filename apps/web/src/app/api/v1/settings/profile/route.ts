import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsActive } from '@/lib/utils/authPredicates';
import handleValidationError from '@/lib/utils/handleValidationError';
import { updateProfileSchema } from '@/schemas/settings.schema';
import { updateProfile } from '@/services/settings/profile.service';

const allowedFields = ['images', 'quickBio', 'bio', 'homeAirport'] as const;

export async function POST(request: NextRequest) {
  try {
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
    } = await request.json();

    const validation = updateProfileSchema.safeParse({
      quickBio,
      bio,
      homeAirport: homeAirportId,
      pfpCrop,
      pfpMimeType,
      bannerCrop,
      bannerMimeType,
    });

    if (!validation.success) {
      const { root, fieldErrors } = handleValidationError(
        validation.error,
        allowedFields,
      );
      return NextResponse.json(
        { message: root, fieldErrors } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const [error, data] = await updateProfile(
      {
        ...validation.data,
        removePfp,
        bannerMode,
        bannerColor,
      },
      user,
    );

    if (error) {
      switch (error.reason) {
        case 'PresignedUrl':
          return NextResponse.json(
            { message: 'Error uploading picture' } satisfies ApiResponse,
            { status: 400 },
          );
        default:
          return NextResponse.json(
            { message: 'Unexpected error' } satisfies ApiResponse,
            { status: 500 },
          );
      }
    }

    return NextResponse.json({
      data,
      message: 'Successfully updated profile',
    } satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
