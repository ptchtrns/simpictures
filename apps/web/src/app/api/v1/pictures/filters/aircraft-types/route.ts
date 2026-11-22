import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { searchAircraftTypes } from '@/services/moderation/catalog.service';

// Aircraft type suggestions for picture list filters, open to everyone as
// only types of aircraft on published pictures are returned.
export async function GET(request: NextRequest) {
  // Read outside the try, so the prerender bail-out is not caught as an error.
  const { searchParams } = new URL(request.url);
  try {
    const q = (searchParams.get('q') ?? '').trim().slice(0, 100);
    if (!q) return NextResponse.json({ data: [] } satisfies ApiResponse);

    const [, aircraftTypes] = await searchAircraftTypes(q, {
      onPublishedPictures: true,
    });

    return NextResponse.json({ data: aircraftTypes } satisfies ApiResponse);
  } catch (e) {
    console.error('[/api/v1/pictures/filters/aircraft-types]', e);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
