import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { twoFactorSchema } from '@/schemas/auth.schema';
import {
  endAuthChallenge,
  getAuthChallenge,
} from '@/services/auth/authChallenge.service';
import { verifySecondFactor } from '@/services/auth/twoFactor.service';
import { signInUser } from '@/services/auth/signIn.service';
import {
  addEvent,
  hasTooManyAttempts,
} from '@/services/securityEvents.service';
import { requestInfo } from '@/lib/utils/requestInfo';

const EXPIRED_MESSAGE = 'Your sign-in has expired. Please log in again.';

export async function POST(request: NextRequest) {
  try {
    const challenge = await getAuthChallenge('two_factor');
    if (!challenge?.userId) {
      return NextResponse.json(
        { message: EXPIRED_MESSAGE } satisfies ApiResponse,
        { status: 401 },
      );
    }

    const { userId } = challenge;
    const { platform, method } = challenge.data;
    const { ip, location } = requestInfo(request.headers);

    // The first factor is already passed, so this guards recovery codes.
    const blocked = await hasTooManyAttempts({
      userId,
      ip,
      types: ['two_factor'],
      limit: 10,
      hours: 2,
    });

    if (blocked) {
      const supportUuid = await addEvent(
        {
          type: 'two_factor',
          successful: false,
          userId,
          ip,
          location,
          platform,
          resultCode: 'rate_limited',
        },
        true,
      );
      return NextResponse.json(
        { message: `Too many attempts. ${supportUuid}` } satisfies ApiResponse,
        { status: 429 },
      );
    }

    const validation = twoFactorSchema.safeParse(await request.json());
    if (!validation.success) {
      return NextResponse.json(
        { message: 'Invalid data.' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const [error] = await verifySecondFactor(
      { id: challenge.id, userId },
      validation.data,
    );

    if (error) {
      if (error.reason === 'Config') {
        return NextResponse.json(
          { message: 'Unexpected error.' } satisfies ApiResponse,
          { status: 500 },
        );
      }
      await addEvent({
        type: 'two_factor',
        successful: false,
        userId,
        ip,
        location,
        platform,
        resultCode: 'invalid_two_factor',
      });
      return 'recoveryCode' in validation.data
        ? NextResponse.json(
            {
              fieldErrors: { recoveryCode: 'Incorrect recovery code' },
            } satisfies ApiResponse,
            { status: 400 },
          )
        : NextResponse.json(
            {
              message: 'The passkey could not be verified. Please try again.',
            } satisfies ApiResponse,
            { status: 400 },
          );
    }

    // Single use: a concurrent request with the same factor gets no session.
    if (!(await endAuthChallenge('two_factor', challenge.id))) {
      return NextResponse.json(
        { message: EXPIRED_MESSAGE } satisfies ApiResponse,
        { status: 401 },
      );
    }

    await signInUser(userId, platform, method, true);

    await addEvent({
      type: 'two_factor',
      successful: true,
      userId,
      ip,
      location,
      platform,
      resultCode: 'signed_in',
    });

    return NextResponse.json({} satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error.' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
