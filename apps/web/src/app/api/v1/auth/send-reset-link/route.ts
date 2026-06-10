import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import { sendResetLink } from '@/services/auth/sendResetLink.service';
import handleValidationError from '@/lib/utils/handleValidationError';
import { sendResetLinkSchema } from '@/schemas/auth.schema';
import { addEvent } from '@/services/securityEvents.service';
import { requestInfo } from '@/lib/utils/requestInfo';

const allowedFields = ['email'] as const;

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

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

    if (error) {
      switch (error.reason) {
        case 'UserNotFound':
          return NextResponse.json(
            {
              fieldErrors: { email: 'No user with such e-mail found' },
            } satisfies ApiResponse,
            { status: 400 },
          );
        case 'RateLimited':
          return NextResponse.json(
            { message: 'Please try again later' } satisfies ApiResponse,
            { status: 429 },
          );
        default:
          return NextResponse.json(
            { message: 'Unexpected error' } satisfies ApiResponse,
            { status: 500 },
          );
      }
    }

    const { ip, location } = requestInfo(request.headers);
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
