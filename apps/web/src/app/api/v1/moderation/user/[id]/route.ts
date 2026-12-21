import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsAdmin } from '@/lib/utils/authPredicates';
import handleValidationError from '@/lib/utils/handleValidationError';
import { updateUserIdentitySchema } from '@/schemas/moderation.schema';
import {
  getModeratedUser,
  updateUserIdentity,
} from '@/services/moderation/userModeration.service';
import { identityCheckResponse } from '@/lib/utils/identityCheck';

const allowedFields = ['username', 'email'] as const;

export async function GET(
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

    // E-mail, sessions and other private details, as sensitive as the actions
    const identityCheck = await identityCheckResponse(user);
    if (identityCheck) return identityCheck;

    const userId = Number((await params).id);
    if (!Number.isSafeInteger(userId)) {
      return NextResponse.json(
        { message: 'Invalid user ID' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const [error, data] = await getModeratedUser(userId);
    if (error) {
      return NextResponse.json(
        { message: 'User not found' } satisfies ApiResponse,
        { status: 404 },
      );
    }

    return NextResponse.json({ data } satisfies ApiResponse);
  } catch (error) {
    console.error('Error loading user for moderation:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}

export async function PATCH(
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

    const validation = updateUserIdentitySchema.safeParse(await request.json());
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

    const [error, data] = await updateUserIdentity(
      userId,
      validation.data,
      user,
    );

    if (error) {
      switch (error.reason) {
        case 'UserNotFound':
          return NextResponse.json(
            { message: 'User not found' } satisfies ApiResponse,
            { status: 404 },
          );
        case 'UsernameTaken':
          return NextResponse.json(
            {
              fieldErrors: { username: 'Username is already taken' },
            } satisfies ApiResponse,
            { status: 409 },
          );
        case 'EmailTaken':
          return NextResponse.json(
            {
              fieldErrors: { email: 'E-mail is already taken' },
            } satisfies ApiResponse,
            { status: 409 },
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
    console.error('Error updating user identity:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
