import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { requestInfo } from '@/lib/utils/requestInfo';
import { identityCheckRequiredResponse } from '@/lib/utils/identityCheck';
import {
  confirmTwoFactorChange,
  removePasskey,
} from '@/services/settings/twoFactor.service';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { message: 'Unauthorized.' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    const id = Number((await params).id);
    if (!Number.isSafeInteger(id) || id < 1) {
      return NextResponse.json(
        { message: 'Passkey not found.' } satisfies ApiResponse,
        { status: 404 },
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

    const [error] = await removePasskey(user, id, info);
    if (error) {
      return NextResponse.json(
        { message: 'Passkey not found.' } satisfies ApiResponse,
        { status: 404 },
      );
    }

    return new NextResponse(null, { status: 204 });
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
