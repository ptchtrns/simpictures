import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsAdmin } from '@/lib/utils/authPredicates';
import { REPORT_KINDS, type ReportKind } from '@/schemas/report.schema';
import { getReports } from '@/services/reports/report.service';

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!sessionUserIsAdmin(user)) {
      return NextResponse.json(
        {
          message: 'Unauthorized to perform this action',
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const params = req.nextUrl.searchParams;
    const cursorParam = params.get('cursor');
    const cursor = cursorParam ? Number(cursorParam) : undefined;

    if (cursor !== undefined && !Number.isInteger(cursor)) {
      return NextResponse.json(
        { message: 'Invalid cursor' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const kindParam = params.get('kind');
    if (kindParam && !REPORT_KINDS.some(({ value }) => value === kindParam)) {
      return NextResponse.json(
        { message: 'Invalid kind' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const pictureParam = params.get('picture');
    const pictureId = pictureParam ? Number(pictureParam) : undefined;
    if (pictureId !== undefined && !Number.isSafeInteger(pictureId)) {
      return NextResponse.json(
        { message: 'Invalid picture' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const [error, result] = await getReports({
      open: params.get('handled') !== 'true',
      kind: (kindParam as ReportKind | null) ?? undefined,
      pictureId,
      cursor,
    });

    if (error) {
      return NextResponse.json(
        { message: 'Unexpected error' } satisfies ApiResponse,
        { status: 500 },
      );
    }

    return NextResponse.json({
      data: result.rows,
      cursor: result.cursor,
      more: result.more,
    } satisfies ApiResponse);
  } catch (error) {
    console.error('Error reading reports:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
