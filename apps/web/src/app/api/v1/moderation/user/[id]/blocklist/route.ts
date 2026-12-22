import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsAdmin } from '@/lib/utils/authPredicates';
import handleValidationError from '@/lib/utils/handleValidationError';
import { blocklistUserSchema } from '@/schemas/moderation.schema';
import { blocklistUser } from '@/services/moderation/userModeration.service';
import { identityCheckResponse } from '@/lib/utils/identityCheck';

const allowedFields = ['ips', 'username', 'email', 'note'] as const;

export async function POST(
  request: NextRequest,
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

    const validation = blocklistUserSchema.safeParse(await request.json());
    if (!validation.success) {
      const { root, fieldErrors } = handleValidationError(
        validation.error,
        allowedFields,
      );
      return NextResponse.json(
        { message: root, fieldErrors } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const [error, data] = await blocklistUser(userId, validation.data, user);

    if (error) {
      switch (error.reason) {
        case 'UserNotFound':
          return NextResponse.json(
            { message: 'User not found' } satisfies ApiResponse,
            { status: 404 },
          );
        case 'NothingSelected':
          return NextResponse.json(
            { message: 'Select something to block' } satisfies ApiResponse,
            { status: 400 },
          );
        default:
          return NextResponse.json(
            { message: 'Unexpected error' } satisfies ApiResponse,
            { status: 500 },
          );
      }
    }

    return NextResponse.json({ data } satisfies ApiResponse);
  } catch (error) {
    console.error('Error adding user to the blocklist:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
