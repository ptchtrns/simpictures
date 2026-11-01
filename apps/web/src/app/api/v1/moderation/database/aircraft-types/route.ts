import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import { searchAircraftTypes } from '@/services/moderation/catalog.service';

// Aircraft type picker of the addon form, by designator or model name.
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

    const q = (request.nextUrl.searchParams.get('q') ?? '')
      .trim()
      .slice(0, 255);
    if (!q) {
      return NextResponse.json({ data: [] } satisfies ApiResponse);
    }

    const [, aircraftTypes] = await searchAircraftTypes(q);

    return NextResponse.json({ data: aircraftTypes } satisfies ApiResponse);
  } catch (error) {
    console.error('Error searching aircraft types:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
