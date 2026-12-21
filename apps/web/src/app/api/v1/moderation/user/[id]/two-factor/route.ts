import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsAdmin } from '@/lib/utils/authPredicates';
import { resetUserTwoFactor } from '@/services/moderation/userModeration.service';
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

    const [error, data] = await resetUserTwoFactor(userId, user);
    if (error) {
      return error.reason === 'TwoFactorOff'
        ? NextResponse.json(
            {
              message: 'Two-factor authentication is already off',
            } satisfies ApiResponse,
            { status: 400 },
          )
        : NextResponse.json(
            { message: 'User not found' } satisfies ApiResponse,
            { status: 404 },
          );
    }

    return NextResponse.json({ data } satisfies ApiResponse);
  } catch (error) {
    console.error('Error resetting two-factor:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
