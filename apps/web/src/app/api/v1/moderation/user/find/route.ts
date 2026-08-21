import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsAdmin } from '@/lib/utils/authPredicates';
import handleValidationError from '@/lib/utils/handleValidationError';
import { findUserSchema } from '@/schemas/moderation.schema';
import { selectUserByAnyIdentifier } from '@/db/queries/users';

const allowedFields = ['identifier'] as const;

export async function POST(request: NextRequest) {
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

    const validation = findUserSchema.safeParse(await request.json());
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

    const found = await selectUserByAnyIdentifier(
      validation.data.identifier.trim(),
    );
    if (!found) {
      return NextResponse.json(
        {
          fieldErrors: { identifier: 'No user matches that' },
        } satisfies ApiResponse,
        { status: 404 },
      );
    }

    return NextResponse.json({ data: found } satisfies ApiResponse);
  } catch (error) {
    console.error('Error looking up a user:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
