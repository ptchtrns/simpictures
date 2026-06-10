import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import { resetPassword } from '@/services/auth/resetPassword.service';
import handleValidationError from '@/lib/utils/handleValidationError';
import { resetPasswordSchema } from '@/schemas/auth.schema';
import { requestInfo } from '@/lib/utils/requestInfo';
import {
  addEvent,
  hasTooManyAttempts,
} from '@/services/securityEvents.service';

const allowedFields = ['newPassword'] as const;

export async function POST(request: NextRequest) {
  try {
    const { resetKey, platform, email, newPassword } = await request.json();
    const { ip, location } = requestInfo(request.headers);

    const blockedPreUser = await hasTooManyAttempts({
      ip,
      identifier: email,
      limit: 10,
      hours: 2,
    });

    if (blockedPreUser) {
      const supportUuid = await addEvent(
        {
          type: 'sign_in',
          successful: false,
          ip,
          location,
          platform,
          identifier: email,
          resultCode: 'rate_limited',
        },
        true,
      );
      return NextResponse.json(
        {
          message: `Too many login attempts. ${supportUuid}`,
        } satisfies ApiResponse,
        { status: 429 },
      );
    }

    const validation = resetPasswordSchema.safeParse({
      newPassword,
      key: resetKey,
      email,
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

    const [error] = await resetPassword(email, resetKey, newPassword);

    if (error) {
      switch (error.reason) {
        case 'UserNotFound':
          return NextResponse.json(
            { message: 'E-mail and key incorrect' } satisfies ApiResponse,
            { status: 400 },
          );
        case 'KeyExpired':
          return NextResponse.json(
            {
              message:
                'Key is too old. Please request password reset one more time.',
            } satisfies ApiResponse,
            { status: 400 },
          );
        case 'SamePassword':
          return NextResponse.json(
            {
              fieldErrors: {
                newPassword:
                  'New password should not be the same as the old one.',
              },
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

    return NextResponse.json({} satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
