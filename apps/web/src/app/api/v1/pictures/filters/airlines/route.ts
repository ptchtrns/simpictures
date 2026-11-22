import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import {
  getPublishedAirlineNames,
  searchAirlines,
} from '@/services/data/data.service';

const MAX_IDS = 30;

// Airline suggestions for picture list filters, open to everyone as only
// airlines already shown on published pictures are returned. With `id`
// parameters, the names of those airlines for the filter's labels.
export async function GET(request: NextRequest) {
  // Read outside the try, so the prerender bail-out is not caught as an error.
  const { searchParams } = new URL(request.url);
  try {
    if (searchParams.has('id')) {
      const ids = searchParams
        .getAll('id')
        .map(Number)
        .filter((id) => Number.isSafeInteger(id) && id > 0)
        .slice(0, MAX_IDS);
      const [, airlines] = await getPublishedAirlineNames(ids);
      return NextResponse.json({ data: airlines } satisfies ApiResponse);
    }

    const q = (searchParams.get('q') ?? '').trim().slice(0, 100);
    if (!q) return NextResponse.json({ data: [] } satisfies ApiResponse);

    const [, airlines] = await searchAirlines(q, { onPublishedPictures: true });

    return NextResponse.json({ data: airlines } satisfies ApiResponse);
  } catch (e) {
    console.error('[/api/v1/pictures/filters/airlines]', e);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
