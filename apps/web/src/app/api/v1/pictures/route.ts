import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import {
  fetchPictures,
  allowedSorts,
  PICTURE_PAGE_SIZE,
  PicturesFilter,
  PictureStatus,
  SortBy,
} from '@/services/pictures/getPictures.service';
import { validate as isValidUUID } from 'uuid';
import { uploadPicture } from '@/services/pictures/uploadPicture.service';
import { pictureUploadSchema } from '@/schemas/pictureUpload.schema';
import handleValidationError from '@/lib/utils/handleValidationError';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsActive } from '@/lib/utils/authPredicates';
import { requestInfo } from '@/lib/utils/requestInfo';

const allowedFields = ['imageMimeType', 'crop'] as const;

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

    const { ip, location } = requestInfo(req.headers);
    const [error, data] = await uploadPicture(validation.data, user, {
      ip,
      location,
    });

    if (error) {
      switch (error.reason) {
        case 'Quota':
          return NextResponse.json(
            { message: 'Submission limit exceeded' } satisfies ApiResponse,
            { status: 429 },
          );
        case 'UploadQuota':
          return NextResponse.json(
            {
              message: `Too many uploads today. ${error.supportUuid}`,
            } satisfies ApiResponse,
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
  } catch (e) {
    console.log('Upload error', e);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    // Lookup mode: full data for specific pictures.
    const ids = searchParams.getAll('id').map(Number);
    const uuids = searchParams.getAll('preview_uuid');

    if (ids.length > 0 || uuids.length > 0) {
      if (ids.some((id) => isNaN(id))) {
        return NextResponse.json(
          {
            message: 'Invalid ID format. All IDs must be numbers.',
          } satisfies ApiResponse,
          { status: 400 },
        );
      }

      if (uuids.some((uuid) => !isValidUUID(uuid))) {
        return NextResponse.json(
          { message: 'Invalid UUID format.' } satisfies ApiResponse,
          { status: 400 },
        );
      }

      const user = await getSessionUser();
      const { rows } = await fetchPictures({ ids, uuids, user });

      return NextResponse.json({ data: rows } satisfies ApiResponse);
    }

    // List mode: a page of the feed.
    const sortByRaw = searchParams.get('sort_by');
    const inverted = searchParams.get('inverted') === 'true';
    const rawCursor = searchParams.get('cursor');

    if (!sortByRaw || !(sortByRaw in allowedSorts)) {
      return NextResponse.json(
        {
          message: `Invalid sort_by. Allowed values: ${Object.keys(allowedSorts).join(', ')}`,
        } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const sortBy: SortBy = sortByRaw as SortBy;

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

    const rawLimit = searchParams.get('limit');
    const limit = rawLimit ? parseInt(rawLimit, 10) : PICTURE_PAGE_SIZE;
    if (isNaN(limit) || limit < 1 || limit > PICTURE_PAGE_SIZE) {
      return NextResponse.json(
        {
          message: `Invalid limit. Allowed values: 1-${PICTURE_PAGE_SIZE}`,
        } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const filter: PicturesFilter = {
      userId: searchParams.has('user_id')
        ? parseInt(searchParams.get('user_id') as string, 10)
        : undefined,
      status: (searchParams.get('status') as PictureStatus) || 'published',
      addonId: searchParams.has('addon_id')
        ? parseInt(searchParams.get('addon_id') as string, 10) || undefined
        : undefined,
      airlineId: searchParams.has('airline_id')
        ? parseInt(searchParams.get('airline_id') as string, 10) || undefined
        : undefined,
      aircraftRegistration:
        searchParams.get('aircraft_reg')?.trim().slice(0, 255) || undefined,
    };

    const user = await getSessionUser();
    const { rows, nextCursor, hasMore } = await fetchPictures({
      filter,
      cursor,
      inverted,
      limit,
      sortBy,
      user,
    });

    return NextResponse.json({
      data: rows,
      cursor: nextCursor,
      more: hasMore,
    } satisfies ApiResponse);
  } catch (e) {
    console.error('[/api/v1/pictures]', e);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
