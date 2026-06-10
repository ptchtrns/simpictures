import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import handleValidationError from '@/lib/utils/handleValidationError';
import { changePasswordSchema } from '@/schemas/settings.schema';
import { changePassword } from '@/services/settings/changePassword.service';

const allowedFields = ['oldPassword', 'newPassword'] as const;

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { message: 'Unauthorized.' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    const { oldPassword, newPassword } = await request.json();

    const validation = changePasswordSchema.safeParse({
      oldPassword,
      newPassword,
    });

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

    const [error] = await changePassword(oldPassword, newPassword, user);

    if (error) {
      switch (error.reason) {
        case 'IncorrectPassword':
          return NextResponse.json(
            {
              fieldErrors: { oldPassword: 'Incorrect password' },
            } satisfies ApiResponse,
            { status: 400 },
          );
        default:
          return NextResponse.json(
            { message: 'Unexpected error' } satisfies ApiResponse,
            { status: 500 },
          );
      }
    }

    return NextResponse.json({
      message: 'Password has been successfully changed',
    } satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
