import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import handleValidationError from '@/lib/utils/handleValidationError';
import { requestInfo } from '@/lib/utils/requestInfo';
import { addPasskeySchema } from '@/schemas/settings.schema';
import { registerPasskey } from '@/services/settings/twoFactor.service';

const allowedFields = ['name'] as const;

const ERROR_MESSAGES = {
  Expired: 'Adding the passkey took too long. Please try again.',
  Invalid: 'The passkey could not be verified. Please try again.',
  AlreadyRegistered: 'This passkey is already added.',
} as const;

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { message: 'Unauthorized.' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    const validation = addPasskeySchema.safeParse(await request.json());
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

    const [error, result] = await registerPasskey(
      user,
      validation.data.response,
      validation.data.name,
      requestInfo(request.headers),
    );
    if (error) {
      if (error.reason === 'Config') {
        return NextResponse.json(
          { message: 'Unexpected error' } satisfies ApiResponse,
          { status: 500 },
        );
      }
      return NextResponse.json(
        { message: ERROR_MESSAGES[error.reason] } satisfies ApiResponse,
        { status: 400 },
      );
    }

    return NextResponse.json({ data: result } satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
