import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import {
  authenticateUser,
  completeSignIn,
} from '@/services/auth/signIn.service';
import handleValidationError from '@/lib/utils/handleValidationError';
import { signInSchema } from '@/schemas/auth.schema';
import { isKillSwitchOn } from '@/lib/killSwitches';
import {
  addEvent,
  hasTooManyAttempts,
} from '@/services/securityEvents.service';
import { requestInfo } from '@/lib/utils/requestInfo';

const allowedFields = ['username', 'password'] as const;

export async function POST(request: NextRequest) {
  try {
    if (await isKillSwitchOn('sign_in_temporarily_disabled')) {
      return NextResponse.json(
        { message: 'Please try again later.' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    if (await getSessionUser()) {
      return NextResponse.json(
        { message: 'Already signed in.' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const { username, password, platform } = await request.json();
    const { ip, location } = requestInfo(request.headers);

    const blockedPreUser = await hasTooManyAttempts({
      ip,
      identifier: username,
      types: ['sign_in'],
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
          identifier: username,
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

    const validation = signInSchema.safeParse({ platform, username, password });

    if (!validation.success) {
      await addEvent({
        type: 'sign_in',
        successful: false,
        ip,
        location,
        platform,
        identifier: username,
        resultCode: 'validation_failed',
      });
      const { root, fieldErrors } = handleValidationError(
        validation.error,
        allowedFields,
      );
      return NextResponse.json(
        { message: root, fieldErrors } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const [authError, authData] = await authenticateUser(username, password);

    if (authError) {
      switch (authError.reason) {
        case 'UserNotFound':
          await addEvent({
            type: 'sign_in',
            successful: false,
            ip,
            location,
            platform,
            identifier: username,
            resultCode: 'user_not_found',
          });
          return NextResponse.json(
            { message: 'Incorrect credentials' } satisfies ApiResponse,
            { status: 401 },
          );
        case 'Banned':
          await addEvent({
            type: 'sign_in',
            successful: false,
            userId: authError.userId,
            ip,
            location,
            platform,
            identifier: username,
            resultCode: 'banned',
          });
          return NextResponse.json(
            {
              fieldErrors: {
                username:
                  'You were banned. Contact support@simpictures.com for more info.',
              },
            } satisfies ApiResponse,
            { status: 403 },
          );
        case 'InvalidPassword': {
          const blockedWithUser = await hasTooManyAttempts({
            ip,
            userId: authError.userId,
            identifier: username,
            types: ['sign_in'],
            limit: 10,
            hours: 2,
          });

          if (blockedWithUser) {
            const supportUuid = await addEvent(
              {
                type: 'sign_in',
                successful: false,
                userId: authError.userId,
                ip,
                location,
                platform,
                identifier: username,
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

          await addEvent({
            type: 'sign_in',
            successful: false,
            userId: authError.userId,
            ip,
            location,
            platform,
            identifier: username,
            resultCode: 'invalid_password',
          });
          return NextResponse.json(
            { message: 'Incorrect credentials' } satisfies ApiResponse,
            { status: 401 },
          );
        }
        default:
          return NextResponse.json(
            { message: 'Unexpected error.' } satisfies ApiResponse,
            { status: 500 },
          );
      }
    }

    const outcome = await completeSignIn(authData.id, platform, 'password');

    await addEvent({
      type: 'sign_in',
      successful: true,
      userId: authData.id,
      ip,
      location,
      platform,
      identifier: username,
      resultCode: outcome,
    });

    return NextResponse.json({
      data: { twoFactor: outcome === 'two_factor_required' },
    } satisfies ApiResponse<{ twoFactor: boolean }>);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error.' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
