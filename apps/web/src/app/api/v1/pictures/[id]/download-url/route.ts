import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsActive } from '@/lib/utils/authPredicates';
import { getPictureDownloadUrl } from '@/services/pictures/download.service';
import { addEvent } from '@/services/securityEvents.service';
import { requestInfo } from '@/lib/utils/requestInfo';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const id = Number((await params).id);
    if (!id || isNaN(id)) {
      return NextResponse.json(
        { message: 'Invalid picture ID.' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const user = await getSessionUser();
    if (!sessionUserIsActive(user)) {
      return NextResponse.json(
        { message: 'Unauthorized.' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    const [error, data] = await getPictureDownloadUrl(id, user);
    if (error) {
      if (error.reason === 'Forbidden') {
        const { ip, location } = requestInfo(req.headers);
        await addEvent({
          type: 'picture_download',
          successful: false,
          ip,
          location,
          userId: user.id,
          resultCode: 'forbidden',
        });
        return NextResponse.json(
          { message: 'Forbidden.' } satisfies ApiResponse,
          { status: 403 },
        );
      }
      return NextResponse.json(
        { message: 'Picture not found.' } satisfies ApiResponse,
        { status: 404 },
      );
    }

    return NextResponse.json({ data } satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
