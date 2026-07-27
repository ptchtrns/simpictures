import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsActive } from '@/lib/utils/authPredicates';
import { commentSchema } from '@/schemas/comment.schema';
import {
  editComment,
  createComment,
  getComments,
} from '@/services/comments/comment.service';

export async function POST(request: NextRequest) {
  try {
    const { comment, pictureId, replyId, editId } = await request.json();

    const user = await getSessionUser();

    if (!sessionUserIsActive(user)) {
      return NextResponse.json(
        {
          message: 'Not enough permissions for this action.',
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const result = commentSchema.safeParse({
      comment,
      pictureId,
      replyId,
      editId,
    });

    if (!result.success) {
      return NextResponse.json(
        {
          message: result.error.issues
            .map((issue) => issue.path + ' ' + issue.message)
            .join(', '),
        } satisfies ApiResponse,
        { status: 400 },
      );
    }

    if (editId) {
      const [error, data] = await editComment(editId, pictureId, comment, user);

      if (error) {
        switch (error.reason) {
          case 'Forbidden':
            return NextResponse.json(
              {
                message: 'Unauthorized to edit this comment',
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
        data,
        message: 'Successfully edited the comment',
      } satisfies ApiResponse);
    }

    const [error, data] = await createComment(
      { comment, pictureId, replyId },
      user,
    );

    if (error) {
      switch (error.reason) {
        case 'RateLimitExceeded':
          return NextResponse.json(
            { message: 'Please try again later' } satisfies ApiResponse,
            { status: 429 },
          );
        case 'ReplyNotFound':
          return NextResponse.json(
            {
              message: "Comment you are trying to reply to doesn't exist",
            } satisfies ApiResponse,
            { status: 400 },
          );
        default:
          return NextResponse.json(
            { message: 'Unexpected error' } satisfies ApiResponse,
            { status: 500 },
          );
      }
    }

    return NextResponse.json({
      data,
      message: 'Successfully created a comment',
    } satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawPictureId = searchParams.get('picture_id');
    const rawCommentId = searchParams.get('comment_id');

    const pictureId =
      rawPictureId !== null && !isNaN(Number(rawPictureId))
        ? Number(rawPictureId)
        : null;

    if (pictureId === null) {
      return NextResponse.json(
        { message: 'picture_id is required' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const commentId =
      rawCommentId !== null && !isNaN(Number(rawCommentId))
        ? Number(rawCommentId)
        : null;

    const rawCursor = searchParams.get('cursor');
    let cursor: number | null = null;
    if (rawCursor) {
      const parsed = parseInt(rawCursor, 10);
      if (isNaN(parsed)) {
        return NextResponse.json(
          { message: 'Invalid cursor' } satisfies ApiResponse,
          { status: 400 },
        );
      }
      cursor = parsed;
    }

    const user = await getSessionUser();
    const [, result] = await getComments(
      pictureId,
      commentId,
      cursor,
      user?.id ?? null,
    );

    return NextResponse.json({
      data: result!.rows,
      cursor: result!.cursor,
      more: result!.more,
    } satisfies ApiResponse);
  } catch (e) {
    console.log(e);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
