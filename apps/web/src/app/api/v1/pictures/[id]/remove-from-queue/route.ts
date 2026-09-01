import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import removeSubmissionFromQueue from '@/services/submissions/removeSubmissionFromQueue.service';

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const id = (await params).id;

    if (!id) {
      return NextResponse.json(
        { message: 'Invalid ID.' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { message: 'Unauthorized.' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    const [error] = await removeSubmissionFromQueue(id, user);

    if (error) {
      switch (error.reason) {
        case 'PictureNotFound':
          return NextResponse.json(
            { message: 'Picture not found.' } satisfies ApiResponse,
            { status: 404 },
          );
        case 'Forbidden':
          return NextResponse.json(
            { message: 'Forbidden.' } satisfies ApiResponse,
            { status: 403 },
          );
        case 'NotQueued':
          return NextResponse.json(
            {
              message: 'Submission is not in the queue.',
            } satisfies ApiResponse,
            { status: 409 },
          );
        case 'HasActiveScreening':
          return NextResponse.json(
            {
              message: 'Submission already had screening activity.',
            } satisfies ApiResponse,
            { status: 409 },
          );
        default:
          return NextResponse.json(
            { message: 'Unexpected error' } satisfies ApiResponse,
            { status: 500 },
          );
      }
    }

    return NextResponse.json({} satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
