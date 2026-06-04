import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import pool from '@/lib/db/pool';
import { NextRequest, NextResponse } from 'next/server';
import {
  createErrorResponse,
  createResponse,
} from '@/lib/utils/createResponse';
import { sessionUserIsActive } from '@/lib/services/auth/authPredicates';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const commentId = Number((await params).id);

    if (!commentId || typeof commentId !== 'number') {
      return NextResponse.json(createErrorResponse('Invalid ID.'), {
        status: 400,
      });
    }

    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(createErrorResponse('Not authenticated.'), {
        status: 401,
      });
    }

    if (!sessionUserIsActive(user)) {
      return NextResponse.json(createErrorResponse('Unauthorized.'), {
        status: 403,
      });
    }

    const commentExists = (
      await pool.query(
        `SELECT EXISTS (SELECT 1 FROM comments WHERE id = $1 AND is_deleted = false) AS exists`,
        [commentId],
      )
    ).rows[0].exists;

    if (!commentExists) {
      return NextResponse.json(createErrorResponse('No such comment.'), {
        status: 404,
      });
    }

    const likedUsers = (
      await pool.query(
        `
        SELECT users.id,
          users.username,
          users.pfp,
          users.pfp_preview_hash,
          users.pfp_storage_version
        FROM comment_likes
        JOIN users ON users.id = comment_likes.user_id
        WHERE comment_likes.comment_id = $1
        ORDER BY comment_likes.created_at DESC;
        `,
        [commentId],
      )
    ).rows;

    return NextResponse.json(createResponse(likedUsers));
  } catch (error: unknown) {
    console.error('Unexpected error:', error);
    return NextResponse.json(createErrorResponse('Internal Server Error'), {
      status: 500,
    });
  }
}
