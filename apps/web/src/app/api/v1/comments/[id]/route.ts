import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsActive } from '@/lib/utils/authPredicates';
import { deleteComment } from '@/services/comments/comment.service';

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const commentId = Number(id);

    if (isNaN(commentId)) {
      return NextResponse.json(
        { message: 'Invalid comment ID' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const user = await getSessionUser();

    if (!sessionUserIsActive(user)) {
      return NextResponse.json(
        {
          message: 'Unauthorized to delete this comment',
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const [error] = await deleteComment(commentId, user);

    if (error) {
      switch (error.reason) {
        case 'CommentNotFound':
        case 'Forbidden':
          return NextResponse.json(
            {
              message: 'Unauthorized to delete this comment',
            } satisfies ApiResponse,
            { status: 403 },
          );
        default:
          return NextResponse.json(
            { message: 'Unexpected error' } satisfies ApiResponse,
            { status: 500 },
          );
      }
    }

    return NextResponse.json({
      message: 'Comment deleted',
    } satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
