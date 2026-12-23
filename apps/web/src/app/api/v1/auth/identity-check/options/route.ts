import { NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { createIdentityCheckOptions } from '@/services/auth/identityCheck.service';

export async function POST() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { message: 'Unauthorized.' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    const [error, options] = await createIdentityCheckOptions(user);
    if (error) {
      return error.reason === 'TwoFactorOff'
        ? NextResponse.json(
            { message: 'This account has no passkeys.' } satisfies ApiResponse,
            { status: 400 },
          )
        : NextResponse.json(
            { message: 'Unexpected error.' } satisfies ApiResponse,
            { status: 500 },
          );
    }

    return NextResponse.json({ data: options } satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error.' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
