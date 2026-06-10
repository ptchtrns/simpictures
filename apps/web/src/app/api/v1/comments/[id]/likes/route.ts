import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsActive } from '@/lib/utils/authPredicates';
import { getCommentLikes } from '@/services/comments/comment.service';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const commentId = Number((await params).id);

    if (!commentId || isNaN(commentId)) {
      return NextResponse.json(
        { message: 'Invalid ID.' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { message: 'Not authenticated.' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    if (!sessionUserIsActive(user)) {
      return NextResponse.json(
        { message: 'Unauthorized.' } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const [error, data] = await getCommentLikes(commentId);

    if (error) {
      switch (error.reason) {
        case 'CommentNotFound':
          return NextResponse.json(
            { message: 'No such comment.' } satisfies ApiResponse,
            { status: 404 },
          );
        default:
          return NextResponse.json(
            { message: 'Unexpected error' } satisfies ApiResponse,
            { status: 500 },
          );
      }
    }

    return NextResponse.json({ data } satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
