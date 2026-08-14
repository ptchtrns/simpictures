import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsActive } from '@/lib/utils/authPredicates';
import handleValidationError from '@/lib/utils/handleValidationError';
import { updateProfileSchema } from '@/schemas/settings.schema';
import { updateProfile } from '@/services/settings/profile.service';
import { requestInfo } from '@/lib/utils/requestInfo';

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
      cancelPfpUpload,
      cancelBannerUpload,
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
      cancelPfpUpload,
      cancelBannerUpload,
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

    const { ip, location } = requestInfo(request.headers);
    const [error, data] = await updateProfile(
      {
        ...validation.data,
        removePfp,
        bannerMode,
        bannerColor,
      },
      user,
      { ip, location },
    );

    if (error) {
      switch (error.reason) {
        case 'UploadQuota':
          return NextResponse.json(
            {
              message: `Too many uploads today. ${error.supportUuid}`,
            } satisfies ApiResponse,
            { status: 429 },
          );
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
