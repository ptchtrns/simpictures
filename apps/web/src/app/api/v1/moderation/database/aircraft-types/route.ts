import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import { searchAircraftTypes } from '@/services/moderation/catalog.service';

// Aircraft type search of the find page and the addon form picker.
export async function GET(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!sessionUserIsDatabaseManager(user)) {
      return NextResponse.json(
        {
          message: 'Unauthorized to perform this action',
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const q = (searchParams.get('q') ?? '').trim().slice(0, 255);
    const limit = Math.min(Number(searchParams.get('limit')) || 15, 100);
    if (!q) {
      return NextResponse.json({ data: [] } satisfies ApiResponse);
    }

    const [, aircraftTypes] = await searchAircraftTypes(q, { limit });

    return NextResponse.json({ data: aircraftTypes } satisfies ApiResponse);
  } catch (error) {
    console.error('Error searching aircraft types:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
