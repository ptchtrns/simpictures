import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db/pool';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { ApiResponse } from '@/app/types/response';
import discordLogger from '@/services/discordLogger.service';

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const commentId = Number(id);

  if (isNaN(commentId)) {
    return NextResponse.json(
      { message: 'Invalid comment ID' } satisfies ApiResponse,
      { status: 400 },
    );
  }

  try {
    const user = await getSessionUser();

    if (!user || user.status === 'unverified' || user.status === 'banned') {
      return NextResponse.json(
        {
          message: 'Unauthorized to delete this comment',
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const commentRow = (
      await pool.query(
        `SELECT picture_id, (user_id = $1) AS can_delete FROM comments WHERE id = $2`,
        [user.id, commentId],
      )
    ).rows[0];

    if (!commentRow?.can_delete) {
      return NextResponse.json(
        {
          message: 'Unauthorized to delete this comment',
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    await pool.query(
      `UPDATE comments SET is_deleted = true, updated_at = null, content = '' WHERE id = $1`,
      [commentId],
    );

    await discordLogger(
      'Comment deleted',
      `[${user.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${user.username}) deleted a comment on [picture](${process.env.NEXT_PUBLIC_BASE_URL}/picture/${commentRow.picture_id})`,
    );

    return NextResponse.json({
      message: 'Comment deleted',
    } satisfies ApiResponse);
  } catch (e) {
    console.log('Error deleting a comment: ', e);
    return NextResponse.json(
      { message: 'Error deleting a comment' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
