import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { sendResetLink } from '@/services/auth/sendResetLink.service';
import handleValidationError from '@/lib/utils/handleValidationError';
import { sendResetLinkSchema } from '@/schemas/auth.schema';
import {
  addEvent,
  hasTooManyAttempts,
} from '@/services/securityEvents.service';
import { requestInfo } from '@/lib/utils/requestInfo';

const allowedFields = ['email'] as const;

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();
    const { ip, location } = requestInfo(request.headers);

    /*
     * Bucketed by IP and counting successes too: every accepted request sends
     * an email, and every response is deliberately the same whether or not the
     * account exists — so the only thing left to limit is request volume.
     */
    const blocked = await hasTooManyAttempts({
      ip,
      types: ['password_reset_request'],
      limit: 10,
      hours: 2,
      includeSuccessful: true,
    });

    if (blocked) {
      const supportUuid = await addEvent(
        {
          type: 'password_reset_request',
          successful: false,
          ip,
          location,
          identifier: typeof email === 'string' ? email : undefined,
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

    const validation = sendResetLinkSchema.safeParse({ email });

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

    const [error, data] = await sendResetLink(email);

    /*
     * UserNotFound and RateLimited (the per-account cooldown) both return the
     * same success response as an actual send. Distinguishing them would let
     * anyone probe which emails have accounts.
     */
    if (error) {
      switch (error.reason) {
        case 'UserNotFound':
          await addEvent({
            type: 'password_reset_request',
            successful: false,
            ip,
            location,
            identifier: email,
            resultCode: 'user_not_found',
          });
          return NextResponse.json({} satisfies ApiResponse);
        case 'RateLimited':
          await addEvent({
            type: 'password_reset_request',
            successful: false,
            ip,
            location,
            identifier: email,
            resultCode: 'rate_limited',
          });
          return NextResponse.json({} satisfies ApiResponse);
        default:
          return NextResponse.json(
            { message: 'Unexpected error' } satisfies ApiResponse,
            { status: 500 },
          );
      }
    }

    await addEvent({
      type: 'password_reset_request',
      successful: true,
      ip,
      location,
      userId: data!.userId,
      identifier: data!.username,
      resultCode: 'sent',
    });

    return NextResponse.json({} satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
