import { NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsActive } from '@/lib/utils/authPredicates';
import { getPictureHistogram } from '@/services/pictures/histogram.service';

export async function GET(
  _req: Request,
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

    const [error, data] = await getPictureHistogram(id, user);
    if (error) {
      if (error.reason === 'Forbidden') {
        return NextResponse.json(
          { message: 'Forbidden.' } satisfies ApiResponse,
          { status: 403 },
        );
      }
      if (error.reason === 'NotProcessed') {
        return NextResponse.json(
          { message: 'The histogram is not ready yet.' } satisfies ApiResponse,
          { status: 404 },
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
