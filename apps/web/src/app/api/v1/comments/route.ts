import { NextRequest, NextResponse } from 'next/server';

import { pgComment } from '@/app/types/data/pgComment';
import pgConnect from '@/lib/db/pgConnect';
import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import {
  createErrorResponse,
  createResponse,
} from '@/lib/utils/createResponse';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawPictureId = searchParams.get('picture_id');
    const rawCommentId = searchParams.get('comment_id');

    // Convert to integer only if valid, otherwise set to null
    const pictureId =
      rawPictureId !== null && !isNaN(Number(rawPictureId))
        ? Number(rawPictureId)
        : null;
    if (pictureId === null) {
      return NextResponse.json(createErrorResponse('picture_id is required'), {
        status: 400,
      });
    }
    const commentId =
      rawCommentId !== null && !isNaN(Number(rawCommentId))
        ? Number(rawCommentId)
        : null;
    const rawCursor = searchParams.get('cursor');
    // Parse cursor according to sortBy
    let cursor: number | null = null;
    if (rawCursor) {
      const parsed = parseInt(rawCursor, 10);
      if (isNaN(parsed)) {
        return NextResponse.json(createErrorResponse('Invalid cursor'), {
          status: 400,
        });
      }
      cursor = parsed;
    }
    const step = commentId ? 3 : 2;
    const client = await pgConnect();
    const user = await getSessionUser();
    const values = [
      pictureId, // $1
      step + 1, // $2
      user?.id, // $3
      cursor, // $4
      commentId, // $5
    ];

    const query = `
      SELECT
        comment.id AS id,
        comment.created_at AS created_at,
        comment.updated_at AS updated_at,

        usr.username AS user_username,
        usr.id AS user_id,
        usr.pfp AS user_pfp,
        usr.pfp_preview_hash AS user_pfp_preview_hash,
        usr.pfp_storage_version AS user_pfp_storage_version,
        usr.status AS user_status,

        comment.is_reply AS is_reply,
        comment.content AS content,
        comment.is_deleted AS is_deleted,

        COALESCE(like_counts.like_count, 0) AS like_count,
        COALESCE(reply_counts.reply_count, 0) AS reply_count,

        EXISTS (
          SELECT 1
          FROM comment_likes
          WHERE comment_likes.comment_id = comment.id
            AND comment_likes.user_id = $3
        ) AS is_liked,

        reply.reply AS reply

      FROM comments AS comment

      LEFT JOIN users usr ON comment.user_id = usr.id

      LEFT JOIN (
        SELECT comment_id, COUNT(*) AS like_count
        FROM comment_likes
        GROUP BY comment_id
      ) AS like_counts
      ON comment.id = like_counts.comment_id

      LEFT JOIN (
        SELECT original_reply_to, COUNT(*) AS reply_count
        FROM comments
        GROUP BY original_reply_to
      ) AS reply_counts
      ON comment.id = reply_counts.original_reply_to

      LEFT JOIN LATERAL (
        SELECT json_build_object(
          'id', r.id,
          'created_at', r.created_at,
          'updated_at', r.updated_at,
          'content', r.content,
          'is_deleted', r.is_deleted,
          'original_reply_to', r.original_reply_to,
          'like_count', COALESCE(rl.like_count, 0),
          'is_liked', EXISTS (
            SELECT 1
            FROM comment_likes cl
            WHERE cl.comment_id = r.id
              AND cl.user_id = $3
          ),
          'user_id', ru.id,
          'user_username', ru.username,
          'user_pfp', ru.pfp,
          'user_pfp_preview_hash', ru.pfp_preview_hash,
          'user_status', ru.status
        ) AS reply  -- Column name
        FROM (
          SELECT *
          FROM comments
          WHERE original_reply_to = comment.id
          ORDER BY id ASC
          LIMIT 1
        ) r
        LEFT JOIN users ru ON r.user_id = ru.id
        LEFT JOIN (
          SELECT comment_id, COUNT(*) AS like_count
          FROM comment_likes
          GROUP BY comment_id
        ) rl ON r.id = rl.comment_id
      ) reply ON comment.is_reply = false  -- Changed alias here

      WHERE
        comment.picture_id = $1
        AND (
          ($5::int IS NULL AND comment.is_reply = false)
          OR (comment.original_reply_to = $5)
        )
        AND ($4::int IS NULL OR (($5::int IS NULL AND comment.id < $4) OR comment.id > $4))

      ORDER BY
        comment.is_deleted DESC,
        CASE 
          WHEN $5 IS NULL THEN comment.id
          ELSE NULL
        END DESC,
        CASE 
            WHEN $5 IS NOT NULL THEN comment.id
            ELSE NULL
        END ASC

      LIMIT $2;
    `;

    const comments: pgComment[] = (await client.query(query, values)).rows;

    const hasMore = comments.length > step;
    if (hasMore) {
      comments.pop(); // remove the extra row
    }
    const lastRow = comments[comments.length - 1];
    const nextCursor = lastRow ? (lastRow.id as number) : undefined;

    // check user ban
    const updatedComments = comments.map((comment) => {
      let newComment = comment;
      if (comment.user_status === 'banned') {
        newComment = {
          ...newComment,
          user_username: 'banned',
          user_pfp: null,
          user_pfp_preview_hash: null,
        };
      }
      if (comment.reply && comment.reply.user_status === 'banned') {
        newComment = {
          ...newComment,
          reply: {
            ...comment.reply,
            user_username: 'banned',
            user_pfp: null,
            user_pfp_preview_hash: null,
          },
        };
      }
      return newComment;
    });
    return NextResponse.json(
      createResponse(updatedComments, undefined, nextCursor, hasMore),
    );
  } catch (error) {
    console.error('Unexpected error', error);
    return NextResponse.json(createErrorResponse('Unexpected error'), {
      status: 500,
    });
  }
}
