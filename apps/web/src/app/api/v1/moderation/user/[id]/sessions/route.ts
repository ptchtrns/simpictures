import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsAdmin } from '@/lib/utils/authPredicates';
import { revokeUserSessions } from '@/services/moderation/userModeration.service';
import { identityCheckResponse } from '@/lib/utils/identityCheck';

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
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

    const identityCheck = await identityCheckResponse(user);
    if (identityCheck) return identityCheck;

    const userId = Number((await params).id);
    if (!Number.isSafeInteger(userId)) {
      return NextResponse.json(
        { message: 'Invalid user ID' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const [error, data] = await revokeUserSessions(userId, user);
    if (error) {
      return NextResponse.json(
        { message: 'User not found' } satisfies ApiResponse,
        { status: 404 },
      );
    }

    return NextResponse.json({ data } satisfies ApiResponse);
  } catch (error) {
    console.error('Error revoking user sessions:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
