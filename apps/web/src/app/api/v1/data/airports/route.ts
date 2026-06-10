import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsActive } from '@/lib/utils/authPredicates';
import { searchAirports } from '@/services/data/data.service';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') ?? '';

    if (!q) {
      return NextResponse.json({ data: [] } satisfies ApiResponse);
    }

    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { message: 'Not authenticated.' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    if (!sessionUserIsActive(user)) {
      return NextResponse.json(
        { message: 'Unauthorized.' } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const [, airports] = await searchAirports(q);

    return NextResponse.json({ data: airports } satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
