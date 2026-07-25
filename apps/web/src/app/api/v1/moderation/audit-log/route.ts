import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsModerator } from '@/lib/utils/authPredicates';
import { getAuditLog } from '@/services/auditLog.service';

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!sessionUserIsModerator(user)) {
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

    const [error, result] = await getAuditLog({
      cursor,
      action: params.get('action') ?? undefined,
      actorUsername: params.get('actor') ?? undefined,
      targetType: params.get('target_type') ?? undefined,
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
    console.error('Error reading audit log:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
