import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsActive } from '@/lib/utils/authPredicates';
import { getPictureDownloadUrl } from '@/services/pictures/download.service';
import {
  addEvent,
  hasTooManyAttempts,
} from '@/services/securityEvents.service';
import { requestInfo } from '@/lib/utils/requestInfo';

const DOWNLOAD_URL_DAILY_LIMIT = 50;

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

    const { ip, location } = requestInfo(req.headers);

    const blocked = await hasTooManyAttempts({
      userId: user.id,
      types: ['picture_download'],
      limit: DOWNLOAD_URL_DAILY_LIMIT,
      hours: 24,
      includeSuccessful: true,
    });
    if (blocked) {
      await addEvent({
        type: 'picture_download',
        successful: false,
        ip,
        location,
        userId: user.id,
        resultCode: 'rate_limited',
      });
      return NextResponse.json(
        { message: 'Too many downloads today.' } satisfies ApiResponse,
        { status: 429 },
      );
    }

    const [error, data] = await getPictureDownloadUrl(id, user);
    if (error) {
      if (error.reason === 'Forbidden') {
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

    await addEvent({
      type: 'picture_download',
      successful: true,
      ip,
      location,
      userId: user.id,
      resultCode: 'downloaded',
    });

    return NextResponse.json({ data } satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
