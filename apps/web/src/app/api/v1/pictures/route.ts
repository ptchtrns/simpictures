import { NextRequest, NextResponse } from 'next/server';
import {
  createErrorResponse,
  createResponse,
} from '@/lib/utils/createResponse';
import {
  fetchPictureList,
  allowedSorts,
  PicturesFilter,
  PictureStatus,
  SortBy,
} from '@/services/pictures/getPictureList.service';
import {
  uploadPicture,
  UploadPicturePayload,
} from '@/services/pictures/uploadPicture.service';

export async function POST(req: NextRequest) {
  try {
    const body: UploadPicturePayload = await req.json();
    const result = await uploadPicture(body);
    return NextResponse.json(result, { status: result.success ? 200 : 400 });
  } catch (error) {
    console.error('Error uploading picture:', error);
    return NextResponse.json(createErrorResponse('Unexpected error'), {
      status: 500,
    });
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
        return NextResponse.json(createErrorResponse('Invalid cursor'), {
          status: 400,
        });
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

    return NextResponse.json(
      createResponse(rows, undefined, nextCursor, hasMore),
    );
  } catch (error) {
    console.error('Error fetching pictures:', error);
    return NextResponse.json(createErrorResponse('Unexpected error'), {
      status: 500,
    });
  }
}
