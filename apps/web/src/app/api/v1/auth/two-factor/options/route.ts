import { NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getAuthChallenge } from '@/services/auth/authChallenge.service';
import { createPasskeyAssertionOptions } from '@/services/auth/twoFactor.service';

export async function POST() {
  try {
    const challenge = await getAuthChallenge('two_factor');
    if (!challenge?.userId) {
      return NextResponse.json(
        {
          message: 'Your sign-in has expired. Please log in again.',
        } satisfies ApiResponse,
        { status: 401 },
      );
    }

    const [error, options] = await createPasskeyAssertionOptions({
      id: challenge.id,
      userId: challenge.userId,
    });
    if (error) {
      return NextResponse.json(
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
