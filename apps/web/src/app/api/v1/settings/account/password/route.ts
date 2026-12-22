import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import handleValidationError from '@/lib/utils/handleValidationError';
import { changePasswordSchema } from '@/schemas/settings.schema';
import { changePassword } from '@/services/settings/changePassword.service';
import { requestInfo } from '@/lib/utils/requestInfo';
import {
  addEvent,
  hasTooManyAttempts,
} from '@/services/securityEvents.service';
import { identityCheckResponse } from '@/lib/utils/identityCheck';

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

    const identityCheck = await identityCheckResponse(user);
    if (identityCheck) return identityCheck;

    const { ip, location } = requestInfo(request.headers);

    /*
     * The old-password check below verifies the account password, so failed
     * attempts are limited exactly like failed sign-ins — otherwise a stolen
     * session cookie could be used to brute-force the password itself.
     */
    const blocked = await hasTooManyAttempts({
      userId: user.id,
      ip,
      types: ['password_change'],
      limit: 10,
      hours: 2,
    });

    if (blocked) {
      const supportUuid = await addEvent(
        {
          type: 'password_change',
          successful: false,
          userId: user.id,
          ip,
          location,
          identifier: user.username,
          resultCode: 'rate_limited',
        },
        true,
      );
      return NextResponse.json(
        {
          message: `Too many attempts. ${supportUuid}`,
        } satisfies ApiResponse,
        { status: 429 },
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
          await addEvent({
            type: 'password_change',
            successful: false,
            userId: user.id,
            ip,
            location,
            identifier: user.username,
            resultCode: 'invalid_password',
          });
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

    await addEvent({
      type: 'password_change',
      successful: true,
      userId: user.id,
      ip,
      location,
      identifier: user.username,
      resultCode: 'password_set',
    });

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
