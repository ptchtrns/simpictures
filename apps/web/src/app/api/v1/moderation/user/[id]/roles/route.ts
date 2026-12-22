import { NextRequest, NextResponse } from 'next/server';
import { USER_ROLE_LABELS } from '@simpictures/shared';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsAdmin } from '@/lib/utils/authPredicates';
import handleValidationError from '@/lib/utils/handleValidationError';
import { updateUserRolesSchema } from '@/schemas/moderation.schema';
import { updateUserRoles } from '@/services/moderation/userModeration.service';
import { identityCheckResponse } from '@/lib/utils/identityCheck';

const allowedFields = ['roles', 'hiddenBadgeRoles'] as const;

export async function PUT(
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

    const validation = updateUserRolesSchema.safeParse(await request.json());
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

    const [error, data] = await updateUserRoles(
      userId,
      validation.data.roles,
      validation.data.hiddenBadgeRoles,
      user,
    );

    if (error) {
      switch (error.reason) {
        case 'UserNotFound':
          return NextResponse.json(
            { message: 'User not found' } satisfies ApiResponse,
            { status: 404 },
          );
        case 'TwoFactorRequired':
          return NextResponse.json(
            {
              fieldErrors: {
                roles: `The user has to add a passkey first. Two-factor authentication is required for: ${error.roles
                  .map((role) => USER_ROLE_LABELS[role])
                  .join(', ')}`,
              },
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
    console.error('Error updating user roles:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
