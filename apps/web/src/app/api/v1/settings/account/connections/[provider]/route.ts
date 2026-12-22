import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { deleteConnection } from '@/services/settings/connections.service';
import { identityCheckResponse } from '@/lib/utils/identityCheck';

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ provider: string }> },
) {
  try {
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { message: 'Unauthorized.' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    const identityCheck = await identityCheckResponse(user);
    if (identityCheck) return identityCheck;

    const { provider } = await params;

    const [error] = await deleteConnection(provider, user);
    if (error) {
      return NextResponse.json(
        {
          message:
            'Set a password before disconnecting Google, otherwise you cannot log in anymore.',
        } satisfies ApiResponse,
        { status: 400 },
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
