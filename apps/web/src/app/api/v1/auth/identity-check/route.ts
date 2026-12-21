import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { requestInfo } from '@/lib/utils/requestInfo';
import { twoFactorSchema } from '@/schemas/auth.schema';
import { verifyIdentity } from '@/services/auth/identityCheck.service';

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { message: 'Unauthorized.' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    const validation = twoFactorSchema.safeParse(await request.json());
    if (!validation.success) {
      return NextResponse.json(
        { message: 'Invalid data.' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const [error] = await verifyIdentity(
      user,
      validation.data,
      requestInfo(request.headers),
    );
    if (!error) return NextResponse.json({} satisfies ApiResponse);

    switch (error.reason) {
      case 'RateLimited':
        return NextResponse.json(
          {
            message: `Too many attempts. ${error.supportUuid}`,
          } satisfies ApiResponse,
          { status: 429 },
        );
      case 'Expired':
        return NextResponse.json(
          {
            message: 'The check has expired. Please try again.',
          } satisfies ApiResponse,
          { status: 400 },
        );
      case 'Invalid':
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
      default:
        return NextResponse.json(
          { message: 'Unexpected error.' } satisfies ApiResponse,
          { status: 500 },
        );
    }
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error.' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
