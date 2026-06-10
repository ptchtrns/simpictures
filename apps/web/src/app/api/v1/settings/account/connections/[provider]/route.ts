import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { deleteConnection } from '@/services/settings/connections.service';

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

    const { provider } = await params;

    await deleteConnection(provider, user);

    return new NextResponse(null, { status: 204 });
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
