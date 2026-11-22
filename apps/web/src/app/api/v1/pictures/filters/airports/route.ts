import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { searchAirports } from '@/services/data/data.service';

// Airport suggestions for picture list filters, open to everyone as only
// airports already shown on published pictures are returned.
export async function GET(request: NextRequest) {
  // Read outside the try, so the prerender bail-out is not caught as an error.
  const { searchParams } = new URL(request.url);
  try {
    const q = (searchParams.get('q') ?? '').trim().slice(0, 100);
    if (!q) return NextResponse.json({ data: [] } satisfies ApiResponse);

    const [, airports] = await searchAirports(q, { onPublishedPictures: true });

    return NextResponse.json({ data: airports } satisfies ApiResponse);
  } catch (e) {
    console.error('[/api/v1/pictures/filters/airports]', e);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
