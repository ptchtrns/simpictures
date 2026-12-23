import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { requestInfo } from '@/lib/utils/requestInfo';
import { identityCheckRequiredResponse } from '@/lib/utils/identityCheck';
import {
  confirmTwoFactorChange,
  regenerateRecoveryCodes,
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

    const info = requestInfo(request.headers);
    const { password } = await request.json();
    const [passwordError] = await confirmTwoFactorChange(user, password, info);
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

    const [error, result] = await regenerateRecoveryCodes(user, info);
    if (error?.reason === 'Config') {
      return NextResponse.json(
        { message: 'Unexpected error' } satisfies ApiResponse,
        { status: 500 },
      );
    }
    if (error) {
      return NextResponse.json(
        {
          message: 'Add a passkey to turn on two-factor authentication first.',
        } satisfies ApiResponse,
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
