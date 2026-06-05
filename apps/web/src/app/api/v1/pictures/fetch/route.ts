import { NextRequest, NextResponse } from 'next/server';
import { fetchFullPictureData } from '@/services/pictures/getPictureData.service';
import { validate as isValidUUID } from 'uuid';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  try {
    const ids = searchParams.getAll('id').map(Number);
    const uuids = searchParams.getAll('preview_uuid');

    if (ids.some((id) => isNaN(id))) {
      return NextResponse.json(
        { error: 'Invalid ID format. All IDs must be numbers.' },
        { status: 400 },
      );
    }

    if (uuids.some((uuid) => !isValidUUID(uuid))) {
      return NextResponse.json(
        { error: 'Invalid UUID format.' },
        { status: 400 },
      );
    }

    const fullPictureObject = await fetchFullPictureData(ids, uuids);

    return fullPictureObject
      ? NextResponse.json(fullPictureObject)
      : NextResponse.json({ error: 'Picture not found' }, { status: 404 });
  } catch (error: unknown) {
    console.error('Error fetching picture data:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 },
    );
  }
}
