import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import { findCountriesWithAirlines } from '@/services/data/data.service';

// Country search of the find page.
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
    const limit = Math.min(Number(searchParams.get('limit')) || 20, 100);

    if (!q) {
      return NextResponse.json({ data: [] } satisfies ApiResponse);
    }

    const [, countries] = await findCountriesWithAirlines(q, limit);

    return NextResponse.json({ data: countries } satisfies ApiResponse);
  } catch (error) {
    console.error('Error searching countries:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
