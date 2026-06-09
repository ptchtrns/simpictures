import { NextRequest, NextResponse } from 'next/server';

import { pgComment } from '@/app/types/data/pgComment';
import pool from '@/lib/db/pool';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { ApiResponse } from '@/app/types/response';
import { z } from 'zod';
import { sessionUserIsActive } from '@/lib/utils/authPredicates';
import sendNotification from '@/services/notification.service';
import discordLogger from '@/services/discordLogger.service';
import { generatePfpUrl, generatePictureUrl } from '@simpictures/shared';

export async function POST(request: NextRequest) {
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

  const Data = z.object({
    comment: z
      .string()
      .min(2, { message: 'Comment should be at least two characters long' })
      .max(500, { message: 'Comment must be 500 or less characters long' }),
    pictureId: z.number(),
    replyId: z.number().optional(),
    editId: z.number().optional(),
  });

  const result = Data.safeParse({ comment, pictureId, replyId, editId });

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

  try {
    let newComment: pgComment | null;

    if (editId) {
      const checkUserRights = (
        await pool.query(
          `SELECT EXISTS (SELECT 1 FROM comments WHERE user_id = $1 AND id = $2) AS exists;`,
          [user.id, editId],
        )
      ).rows[0]['exists'];

      if (!checkUserRights) {
        return NextResponse.json(
          {
            message: 'Unauthorized to edit this comment',
          } satisfies ApiResponse,
          { status: 403 },
        );
      }

      newComment = (
        await pool.query(
          `
          WITH updated_comment AS (
            UPDATE comments SET updated_at = $1, content = $2 WHERE id = $3
            RETURNING id, created_at, user_id, reply_to, original_reply_to, content, updated_at, is_deleted
          )
          SELECT
            uc.id,
            uc.created_at,
            usr.username AS user_username,
            usr.pfp AS user_pfp,
            uc.reply_to,
            uc.original_reply_to,
            uc.content,
            uc.updated_at,
            uc.is_deleted,
            0 AS like_count
          FROM updated_comment uc
          JOIN users usr ON uc.user_id = usr.id;
        `,
          [new Date(), comment, editId],
        )
      ).rows[0];

      await discordLogger(
        'Comment edited',
        `[${user.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${user.username}) edited a [comment](${process.env.NEXT_PUBLIC_BASE_URL}/picture/${pictureId})`,
      );

      return NextResponse.json({
        data: newComment,
        message: 'Successfully edited the comment',
      } satisfies ApiResponse);
    } else {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const count = (
        await pool.query(
          `SELECT COUNT(*) FROM comments WHERE user_id = $1 AND created_at >= $2 AND created_at <= NOW();`,
          [user.id, startOfDay],
        )
      ).rows[0]['count'];

      if (count >= 10) {
        return NextResponse.json(
          { message: 'Please try again later' } satisfies ApiResponse,
          { status: 429 },
        );
      }

      const replyToCheck = replyId
        ? (
            await pool.query(
              `SELECT COUNT(*) FROM comments WHERE id = $1 AND is_deleted = FALSE`,
              [replyId],
            )
          ).rows[0]['count'] != 0
        : true;

      if (!replyToCheck) {
        return NextResponse.json(
          {
            message: "Comment you are trying to reply to doesn't exist",
          } satisfies ApiResponse,
          { status: 400 },
        );
      }

      const picture = (
        await pool.query(
          `SELECT user_id, image, storage_version FROM pictures WHERE id = $1`,
          [pictureId],
        )
      ).rows[0];

      newComment = (
        await pool.query(
          `
          WITH RECURSIVE find_original AS (
            SELECT id, reply_to FROM comments WHERE id = $3
            UNION ALL
            SELECT c.id, c.reply_to FROM comments c
            JOIN find_original fo ON c.id = fo.reply_to
            WHERE fo.reply_to IS NOT NULL
          ),
          inserted_comment AS (
            INSERT INTO comments (user_id, picture_id, reply_to, original_reply_to, content, updated_at, is_deleted, is_reply)
            VALUES ($1, $2, $3,
                    CASE WHEN $3 IS NULL THEN NULL
                        ELSE (SELECT id FROM find_original WHERE reply_to IS NULL LIMIT 1)
                    END,
                    $4, $5, $6,
                    CASE WHEN $3 IS NULL THEN FALSE ELSE TRUE END)
            RETURNING id, created_at, user_id, reply_to, original_reply_to, content, updated_at, is_deleted
          )
          SELECT
            ic.id,
            ic.created_at,
            usr.username AS user_username,
            usr.pfp AS user_pfp,
            ic.reply_to,
            ic.original_reply_to,
            ic.content,
            ic.updated_at,
            ic.is_deleted,
            0 AS like_count
          FROM inserted_comment ic
          JOIN users usr ON ic.user_id = usr.id;
          `,
          [user.id, pictureId, replyId || null, comment, null, false],
        )
      ).rows[0];

      const reply =
        replyId &&
        (
          await pool.query(`SELECT user_id FROM comments WHERE id = $1`, [
            replyId,
          ])
        ).rows[0];

      if (replyId && reply) {
        if (reply.user_id !== user.id) {
          await sendNotification({
            userId: reply.user_id,
            codename: 'reply',
            instance: newComment?.id ?? 0,
            data: {
              panel: {
                text: `${user.username} replied to your comment!`,
                link: `/picture/${pictureId}`,
                imageUrl: generatePictureUrl(
                  picture.storage_version,
                  picture.image,
                  'small',
                ),
              },
              email: {
                imageUrl: generatePictureUrl(
                  picture.storage_version,
                  picture.image,
                  'full',
                ),
                pictureUrl: `https://simpictures.com/picture/${pictureId}`,
                replyContent: comment,
                replyAuthorUsername: user.username,
                replyAuthorPfpUrl: generatePfpUrl(
                  user.pfp,
                  user.pfp_storage_version,
                  'small',
                ),
              },
            },
          });
        }
      } else {
        if (picture.user_id !== user.id) {
          await sendNotification({
            userId: picture.user_id,
            codename: 'comment',
            instance: newComment?.id ?? 0,
            data: {
              panel: {
                text: `${user.username} left a comment under your picture!`,
                link: `/picture/${pictureId}`,
                imageUrl: generatePictureUrl(
                  picture.storage_version,
                  picture.image,
                  'full',
                ),
              },
              email: {
                imageUrl: generatePictureUrl(
                  picture.storage_version,
                  picture.image,
                  'small',
                ),
                pictureUrl: `https://simpictures.com/picture/${pictureId}`,
                commentContent: comment,
                commentAuthorUsername: user.username,
                commentAuthorPfpUrl: generatePfpUrl(
                  user.pfp,
                  user.pfp_storage_version,
                  'small',
                ),
              },
            },
          });
        }
      }

      await discordLogger(
        'Comment created',
        `[${user.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${user.username}) wrote a [comment](${process.env.NEXT_PUBLIC_BASE_URL}/picture/${pictureId})`,
      );

      return NextResponse.json({
        data: newComment,
        message: 'Successfully created a comment',
      } satisfies ApiResponse);
    }
  } catch (e) {
    console.log(e);
    return NextResponse.json(
      { message: 'Error creating a new comment' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}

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
    // Parse cursor according to sortBy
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
    const step = commentId ? 3 : 2;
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

    const comments: pgComment[] = (await pool.query(query, values)).rows;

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
    return NextResponse.json({
      data: updatedComments,
      cursor: nextCursor,
      more: hasMore,
    } satisfies ApiResponse);
  } catch (error) {
    console.error('Unexpected error', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
