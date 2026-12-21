import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { requestInfo } from '@/lib/utils/requestInfo';
import { identityCheckRequiredResponse } from '@/lib/utils/identityCheck';
import {
  confirmTwoFactorChange,
  createPasskeyRegistrationOptions,
} from '@/services/settings/twoFactor.service';

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { message: 'Unauthorized.' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    const { password } = await request.json();
    const [passwordError] = await confirmTwoFactorChange(
      user,
      password,
      requestInfo(request.headers),
    );
    if (passwordError) {
      if (passwordError.reason === 'IdentityCheckRequired')
        return identityCheckRequiredResponse();
      return passwordError.reason === 'RateLimited'
        ? NextResponse.json(
            {
              message: `Too many attempts. ${passwordError.supportUuid}`,
            } satisfies ApiResponse,
            { status: 429 },
          )
        : NextResponse.json(
            {
              fieldErrors: { password: 'Incorrect password' },
            } satisfies ApiResponse,
            { status: 400 },
          );
    }

    const [error, options] = await createPasskeyRegistrationOptions(user);
    if (error) {
      return NextResponse.json(
        { message: 'Unexpected error' } satisfies ApiResponse,
        { status: 500 },
      );
    }

    return NextResponse.json({ data: options } satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
