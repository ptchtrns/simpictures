import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import { fetchFullPictureData } from '@/services/pictures/getPictureData.service';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { validate as isValidUUID } from 'uuid';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const ids = searchParams.getAll('id').map(Number);
    const uuids = searchParams.getAll('preview_uuid');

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
    const fullPictureObject = await fetchFullPictureData(ids, uuids, user);

    return fullPictureObject
      ? NextResponse.json(fullPictureObject)
      : NextResponse.json(
          { message: 'Picture not found' } satisfies ApiResponse,
          { status: 404 },
        );
  } catch (e) {
    console.error('[/api/v1/pictures/fetch]', e);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
