import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserCanScreen } from '@/lib/utils/authPredicates';
import { getScreenerVotesPage } from '@/services/submissions/pullSubmission.service';

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!sessionUserCanScreen(user)) {
      return NextResponse.json(
        {
          message: 'Unauthorized to perform this action',
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const cursorParam = req.nextUrl.searchParams.get('cursor');
    const cursor = cursorParam ? Number(cursorParam) : undefined;

    if (cursor !== undefined && !Number.isInteger(cursor)) {
      return NextResponse.json(
        { message: 'Invalid cursor' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const page = await getScreenerVotesPage(user, cursor);

    return NextResponse.json(page satisfies ApiResponse);
  } catch (error) {
    console.error('Error reading screener votes:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
