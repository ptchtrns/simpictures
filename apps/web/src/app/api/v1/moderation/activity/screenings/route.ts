import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserCanViewScreenerActivity } from '@/lib/utils/authPredicates';
import { getScreenerScreeningsPage } from '@/services/moderation/screenerActivity.service';

export async function GET(req: NextRequest) {
  try {
    const params = req.nextUrl.searchParams;
    const screenerId = Number(params.get('screener'));
    const cursorParam = params.get('cursor');
    const cursor = cursorParam ? Number(cursorParam) : undefined;

    if (
      !Number.isSafeInteger(screenerId) ||
      (cursor !== undefined && !Number.isInteger(cursor))
    ) {
      return NextResponse.json(
        { message: 'Invalid parameters' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const user = await getSessionUser();
    if (!sessionUserCanViewScreenerActivity(user, screenerId)) {
      return NextResponse.json(
        {
          message: 'Unauthorized to perform this action',
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const page = await getScreenerScreeningsPage(screenerId, cursor);

    return NextResponse.json(page satisfies ApiResponse);
  } catch (error) {
    console.error('Error reading screener activity:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
