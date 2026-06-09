import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import {
  fetchPictureList,
  allowedSorts,
  PicturesFilter,
  PictureStatus,
  SortBy,
} from '@/services/pictures/getPictureList.service';
import { uploadPicture } from '@/services/pictures/uploadPicture.service';
import { pictureUploadSchema } from '@/schemas/picture.schema';
import handleValidationError from '@/lib/utils/handleValidationError';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsActive } from '@/lib/utils/authPredicates';

const allowedFields = [
  'image',
  'flightsim',
  'aircraftReg',
  'airline',
  'departure',
  'arrival',
  'aircraft',
  'flightNumber',
  'callsign',
  'blockTime',
  'locationType',
  'locationAirport',
  'customLocation',
  'addons',
  'description',
  'license',
] as const; // preserves string literal types

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();

    if (!sessionUserIsActive(user)) {
      return NextResponse.json(
        {
          message: 'Not enough permissions for this action.',
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const body = await req.json();
    const validation = pictureUploadSchema.safeParse(body);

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

    const [error, data] = await uploadPicture(validation.data, user);

    if (error) {
      switch (error.reason) {
        case 'Quota':
          return NextResponse.json(
            { message: 'Submission limit exceeded' } satisfies ApiResponse,
            { status: 429 },
          );
        case 'PresignedUrl':
          return NextResponse.json(
            { message: 'Error preparing upload' } satisfies ApiResponse,
            { status: 500 },
          );
        default:
          return NextResponse.json(
            { message: 'Unexpected error' } satisfies ApiResponse,
            { status: 500 },
          );
      }
    }

    return NextResponse.json({ data } satisfies ApiResponse, { status: 201 });
  } catch (error) {
    console.error('Error uploading picture:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    // Read query parameters
    const sortByRaw = searchParams.get('sort_by');
    const inverted = searchParams.get('inverted') === 'true';
    const rawCursor = searchParams.get('cursor');

    // Validate sortBy
    if (!sortByRaw || !(sortByRaw in allowedSorts)) {
      return NextResponse.json(
        {
          error: `Invalid sort_by. Allowed values: ${Object.keys(allowedSorts).join(', ')}`,
        },
        { status: 400 },
      );
    }

    const sortBy: SortBy = sortByRaw as SortBy;

    // Parse cursor according to sortBy
    let cursor: number | null = null;

    if (rawCursor) {
      const parsed = parseInt(rawCursor, 10);
      if (isNaN(parsed)) {
        return NextResponse.json(
          { message: 'Invalid cursor' } satisfies ApiResponse,
          { status: 400 },
        );
      }
      cursor = parsed;
    }

    const filter: PicturesFilter = {
      user_id: searchParams.has('user_id')
        ? parseInt(searchParams.get('user_id') as string, 10)
        : undefined,
      status: (searchParams.get('status') as PictureStatus) || 'published',
    };

    const { rows, nextCursor, hasMore } = await fetchPictureList(
      filter,
      cursor,
      inverted,
      sortBy,
    );

    return NextResponse.json({
      data: rows,
      cursor: nextCursor,
      more: hasMore,
    } satisfies ApiResponse);
  } catch (error) {
    console.error('Error fetching pictures:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
