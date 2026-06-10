import 'server-only';

import pool from '@/lib/db/pool';
import discordLogger from '@/services/discordLogger.service';
import sendNotification from '@/services/notification.service';
import { generatePfpUrl, generatePictureUrl } from '@simpictures/shared';
import { ok, err } from '@/lib/utils/result';
import type { pgComment } from '@/app/types/data/pgComment';
import type SessionUser from '@/types/SessionUser';

export async function editComment(
  editId: number,
  pictureId: number,
  comment: string,
  user: SessionUser,
) {
  const canEdit = (
    await pool.query(
      `SELECT EXISTS (
        SELECT 1 FROM comments WHERE user_id = $1 AND id = $2
      ) AS exists`,
      [user.id, editId],
    )
  ).rows[0]['exists'];

  if (!canEdit) return err({ reason: 'Forbidden' as const });

  const newComment: pgComment = (
    await pool.query(
      `WITH updated_comment AS (
        UPDATE comments SET updated_at = $1, content = $2 WHERE id = $3
        RETURNING id, created_at, user_id, reply_to, original_reply_to, content, updated_at, is_deleted
      )
      SELECT
        uc.id, uc.created_at,
        usr.username AS user_username,
        usr.pfp AS user_pfp,
        uc.reply_to, uc.original_reply_to, uc.content, uc.updated_at, uc.is_deleted,
        0 AS like_count
      FROM updated_comment uc
      JOIN users usr ON uc.user_id = usr.id`,
      [new Date(), comment, editId],
    )
  ).rows[0];

  await discordLogger(
    'Comment edited',
    `[${user.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${user.username}) edited a [comment](${process.env.NEXT_PUBLIC_BASE_URL}/picture/${pictureId})`,
  );

  return ok(newComment);
}

export async function createComment(
  {
    comment,
    pictureId,
    replyId,
  }: { comment: string; pictureId: number; replyId?: number },
  user: SessionUser,
) {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const count = (
    await pool.query(
      `SELECT COUNT(*) FROM comments WHERE user_id = $1 AND created_at >= $2 AND created_at <= NOW()`,
      [user.id, startOfDay],
    )
  ).rows[0]['count'];

  if (count >= 10) return err({ reason: 'RateLimitExceeded' as const });

  if (replyId) {
    const replyExists =
      (
        await pool.query(
          `SELECT COUNT(*) FROM comments WHERE id = $1 AND is_deleted = FALSE`,
          [replyId],
        )
      ).rows[0]['count'] != 0;
    if (!replyExists) return err({ reason: 'ReplyNotFound' as const });
  }

  const picture = (
    await pool.query(
      `SELECT user_id, image, storage_version FROM pictures WHERE id = $1`,
      [pictureId],
    )
  ).rows[0];

  const newComment: pgComment = (
    await pool.query(
      `WITH RECURSIVE find_original AS (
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
        ic.id, ic.created_at,
        usr.username AS user_username,
        usr.pfp AS user_pfp,
        ic.reply_to, ic.original_reply_to, ic.content, ic.updated_at, ic.is_deleted,
        0 AS like_count
      FROM inserted_comment ic
      JOIN users usr ON ic.user_id = usr.id`,
      [user.id, pictureId, replyId || null, comment, null, false],
    )
  ).rows[0];

  if (replyId) {
    const reply = (
      await pool.query(`SELECT user_id FROM comments WHERE id = $1`, [replyId])
    ).rows[0];
    if (reply && reply.user_id !== user.id) {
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

  return ok(newComment);
}

export async function deleteComment(commentId: number, user: SessionUser) {
  const commentRow = (
    await pool.query(
      `SELECT picture_id, (user_id = $1) AS can_delete FROM comments WHERE id = $2`,
      [user.id, commentId],
    )
  ).rows[0];

  if (!commentRow) return err({ reason: 'CommentNotFound' as const });
  if (!commentRow.can_delete) return err({ reason: 'Forbidden' as const });

  await pool.query(
    `UPDATE comments SET is_deleted = true, updated_at = null, content = '' WHERE id = $1`,
    [commentId],
  );

  await discordLogger(
    'Comment deleted',
    `[${user.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${user.username}) deleted a comment on [picture](${process.env.NEXT_PUBLIC_BASE_URL}/picture/${commentRow.picture_id})`,
  );

  return ok(undefined);
}

export async function toggleCommentLike(commentId: number, user: SessionUser) {
  const commentExists = (
    await pool.query(
      `SELECT EXISTS (
        SELECT 1 FROM comments WHERE id = $1 AND is_deleted = false
      ) AS exists`,
      [commentId],
    )
  ).rows[0].exists;

  if (!commentExists) return err({ reason: 'CommentNotFound' as const });

  const comment = (
    await pool.query(
      `SELECT c.user_id, c.picture_id, c.content, u.username, u.pfp
       FROM comments c JOIN users u ON c.user_id = u.id WHERE c.id = $1`,
      [commentId],
    )
  ).rows[0];

  const picture = (
    await pool.query(
      `SELECT image, storage_version FROM pictures WHERE id = $1`,
      [comment.picture_id],
    )
  ).rows[0];

  const likeExists = (
    await pool.query(
      `SELECT EXISTS (
        SELECT 1 FROM comment_likes WHERE comment_id = $1 AND user_id = $2
      ) AS exists`,
      [commentId, user.id],
    )
  ).rows[0].exists;

  let action: 'removed' | 'added';

  if (likeExists) {
    await pool.query(
      `DELETE FROM comment_likes WHERE comment_id = $1 AND user_id = $2`,
      [commentId, user.id],
    );
    action = 'removed';
  } else {
    await pool.query(
      `INSERT INTO comment_likes (comment_id, user_id) VALUES ($1, $2)`,
      [commentId, user.id],
    );

    const currentCount = (
      await pool.query(
        `SELECT COUNT(*) FROM comment_likes WHERE comment_id = $1`,
        [commentId],
      )
    ).rows[0]['count'];

    if (currentCount == 1) {
      await sendNotification({
        userId: comment.user_id,
        codename: 'comment_like',
        instance: commentId,
        data: {
          panel: {
            text: 'Someone liked your comment!',
            link: `/picture/${comment.picture_id}`,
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
            pictureUrl: `https://simpictures.com/picture/${comment.picture_id}`,
            commentAuthorUsername: comment.username,
            commentAuthorPfpUrl: comment.pfp,
            commentContent: comment.content,
          },
        },
      });
    }

    action = 'added';
  }

  return ok(action);
}

export async function getCommentLikes(commentId: number) {
  const commentExists = (
    await pool.query(
      `SELECT EXISTS (
        SELECT 1 FROM comments WHERE id = $1 AND is_deleted = false
      ) AS exists`,
      [commentId],
    )
  ).rows[0].exists;

  if (!commentExists) return err({ reason: 'CommentNotFound' as const });

  const likedUsers = (
    await pool.query(
      `SELECT users.id, users.username, users.pfp, users.pfp_preview_hash, users.pfp_storage_version
       FROM comment_likes
       JOIN users ON users.id = comment_likes.user_id
       WHERE comment_likes.comment_id = $1
       ORDER BY comment_likes.created_at DESC`,
      [commentId],
    )
  ).rows;

  return ok(likedUsers);
}

export async function getComments(
  pictureId: number,
  commentId: number | null,
  cursor: number | null,
  userId: number | null,
) {
  const step = commentId ? 3 : 2;
  const values = [pictureId, step + 1, userId, cursor, commentId];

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
      ) AS reply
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
    ) reply ON comment.is_reply = false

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
  if (hasMore) comments.pop();
  const lastRow = comments[comments.length - 1];
  const nextCursor = lastRow ? (lastRow.id as number) : undefined;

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

  return ok({ rows: updatedComments, cursor: nextCursor, more: hasMore });
}
