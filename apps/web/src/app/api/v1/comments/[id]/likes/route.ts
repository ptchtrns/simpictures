import { getSessionUser } from '@/services/auth/getSessionUser';
import pool from '@/lib/db/pool';
import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import { sessionUserIsActive } from '@/lib/utils/authPredicates';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const commentId = Number((await params).id);

    if (!commentId || typeof commentId !== 'number') {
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

    const commentExists = (
      await pool.query(
        `SELECT EXISTS (SELECT 1 FROM comments WHERE id = $1 AND is_deleted = false) AS exists`,
        [commentId],
      )
    ).rows[0].exists;

    if (!commentExists) {
      return NextResponse.json(
        { message: 'No such comment.' } satisfies ApiResponse,
        { status: 404 },
      );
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

    return NextResponse.json({ data: likedUsers } satisfies ApiResponse);
  } catch (error: unknown) {
    console.error('Unexpected error:', error);
    return NextResponse.json(
      { message: 'Internal Server Error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
