import 'server-only';

import { and, desc, eq, sql } from 'drizzle-orm';

import type { pgComment } from '@/types/data/pgComment';

import { db } from '../index';
import { commentLikes, comments, users } from '../schema';

export async function selectCommentOwnership(
  userId: number,
  commentId: number,
): Promise<boolean> {
  const result = await db
    .select({ id: comments.id })
    .from(comments)
    .where(and(eq(comments.userId, userId), eq(comments.id, commentId)))
    .limit(1);
  return result.length > 0;
}

export async function updateCommentContent(
  id: number,
  content: string,
  updatedAt: string,
): Promise<pgComment | null> {
  const [updated] = await db
    .update(comments)
    .set({ content, updatedAt })
    .where(eq(comments.id, id))
    .returning({
      id: comments.id,
      createdAt: comments.createdAt,
      userId: comments.userId,
      replyTo: comments.replyTo,
      originalReplyTo: comments.originalReplyTo,
      content: comments.content,
      updatedAt: comments.updatedAt,
      isDeleted: comments.isDeleted,
    });

  if (!updated) return null;

  const [usr] = await db
    .select({ username: users.username, pfp: users.pfp })
    .from(users)
    .where(eq(users.id, updated.userId))
    .limit(1);

  return {
    ...updated,
    userUsername: usr?.username ?? '',
    userPfp: usr?.pfp ?? null,
    likeCount: 0,
  } as unknown as pgComment;
}

export async function selectCommentCountToday(
  userId: number,
  startOfDay: Date,
): Promise<number> {
  const result = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(comments)
    .where(
      and(
        eq(comments.userId, userId),
        sql`${comments.createdAt} >= ${startOfDay.toISOString()}`,
        sql`${comments.createdAt} <= NOW()`,
      ),
    );
  return Number(result[0]?.count ?? 0);
}

export async function selectCommentExists(id: number): Promise<boolean> {
  const result = await db
    .select({ id: comments.id })
    .from(comments)
    .where(and(eq(comments.id, id), eq(comments.isDeleted, false)))
    .limit(1);
  return result.length > 0;
}

export async function insertCommentWithOriginalReplyTo(
  userId: number,
  pictureId: number,
  replyId: number | null,
  content: string,
): Promise<pgComment | null> {
  const result = await db.execute(sql`
    WITH RECURSIVE find_original AS (
      SELECT id, reply_to FROM comments WHERE id = ${replyId}
      UNION ALL
      SELECT c.id, c.reply_to FROM comments c
      JOIN find_original fo ON c.id = fo.reply_to
      WHERE fo.reply_to IS NOT NULL
    ),
    inserted_comment AS (
      INSERT INTO comments (user_id, picture_id, reply_to, original_reply_to, content, updated_at, is_deleted, is_reply)
      VALUES (
        ${userId}, ${pictureId}, ${replyId},
        CASE WHEN ${replyId}::bigint IS NULL THEN NULL
             ELSE (SELECT id FROM find_original WHERE reply_to IS NULL LIMIT 1)
        END,
        ${content}, NULL, FALSE,
        CASE WHEN ${replyId}::bigint IS NULL THEN FALSE ELSE TRUE END
      )
      RETURNING id, created_at, user_id, reply_to, original_reply_to, content, updated_at, is_deleted
    )
    SELECT
      ic.id, ic.created_at AS "createdAt",
      usr.username AS "userUsername",
      usr.pfp AS "userPfp",
      ic.reply_to AS "replyTo", ic.original_reply_to AS "originalReplyTo", ic.content, ic.updated_at AS "updatedAt", ic.is_deleted AS "isDeleted",
      0 AS "likeCount"
    FROM inserted_comment ic
    JOIN users usr ON ic.user_id = usr.id
  `);
  return (result.rows[0] as unknown as pgComment) ?? null;
}

export async function selectCommentUserId(
  commentId: number,
): Promise<{ userId: number } | null> {
  const result = await db
    .select({ userId: comments.userId })
    .from(comments)
    .where(eq(comments.id, commentId))
    .limit(1);
  return result[0] ?? null;
}

export async function selectCommentForDelete(
  userId: number,
  commentId: number,
) {
  const result = await db
    .select({
      pictureId: comments.pictureId,
      canDelete: sql<boolean>`${comments.userId} = ${userId}`,
    })
    .from(comments)
    .where(eq(comments.id, commentId))
    .limit(1);
  return result[0] ?? null;
}

export async function updateCommentDeleted(commentId: number): Promise<void> {
  await db
    .update(comments)
    .set({ isDeleted: true, updatedAt: null, content: '' })
    .where(eq(comments.id, commentId));
}

export async function selectCommentWithUser(commentId: number) {
  const result = await db
    .select({
      userId: comments.userId,
      pictureId: comments.pictureId,
      content: comments.content,
      username: users.username,
      pfp: users.pfp,
    })
    .from(comments)
    .innerJoin(users, eq(comments.userId, users.id))
    .where(eq(comments.id, commentId))
    .limit(1);
  return result[0] ?? null;
}

export async function selectCommentLikeExists(
  commentId: number,
  userId: number,
): Promise<boolean> {
  const result = await db
    .select({ id: commentLikes.id })
    .from(commentLikes)
    .where(
      and(
        eq(commentLikes.commentId, commentId),
        eq(commentLikes.userId, userId),
      ),
    )
    .limit(1);
  return result.length > 0;
}

export async function deleteCommentLike(
  commentId: number,
  userId: number,
): Promise<void> {
  await db
    .delete(commentLikes)
    .where(
      and(
        eq(commentLikes.commentId, commentId),
        eq(commentLikes.userId, userId),
      ),
    );
}

export async function insertCommentLike(
  commentId: number,
  userId: number,
): Promise<void> {
  await db.insert(commentLikes).values({ commentId, userId });
}

export async function selectCommentLikeCount(
  commentId: number,
): Promise<number> {
  const result = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(commentLikes)
    .where(eq(commentLikes.commentId, commentId));
  return Number(result[0]?.count ?? 0);
}

export async function selectCommentLikedUsers(commentId: number) {
  return await db
    .select({
      id: users.id,
      username: users.username,
      pfp: users.pfp,
      pfpPreviewHash: users.pfpPreviewHash,
      pfpStorageVersion: users.pfpStorageVersion,
    })
    .from(commentLikes)
    .innerJoin(users, eq(users.id, commentLikes.userId))
    .where(eq(commentLikes.commentId, commentId))
    .orderBy(desc(commentLikes.createdAt));
}

export async function selectComments(
  pictureId: number,
  limit: number,
  userId: number | null,
  cursor: number | null,
  commentId: number | null,
): Promise<pgComment[]> {
  const result = await db.execute(sql`
    SELECT
      comment.id AS id,
      comment.created_at AS "createdAt",
      comment.updated_at AS "updatedAt",

      usr.username AS "userUsername",
      usr.id AS "userId",
      usr.pfp AS "userPfp",
      usr.pfp_preview_hash AS "userPfpPreviewHash",
      usr.pfp_storage_version AS "userPfpStorageVersion",
      EXISTS (
        SELECT 1
        FROM user_roles
        WHERE user_roles.user_id = usr.id
          AND user_roles.role = 'banned'
      ) AS "userBanned",

      comment.is_reply AS "isReply",
      comment.content AS content,
      comment.is_deleted AS "isDeleted",

      COALESCE(like_counts.like_count, 0) AS "likeCount",
      COALESCE(reply_counts.reply_count, 0) AS "replyCount",

      EXISTS (
        SELECT 1
        FROM comment_likes
        WHERE comment_likes.comment_id = comment.id
          AND comment_likes.user_id = ${userId}
      ) AS "isLiked",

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
        'createdAt', r.created_at,
        'updatedAt', r.updated_at,
        'content', r.content,
        'isDeleted', r.is_deleted,
        'originalReplyTo', r.original_reply_to,
        'likeCount', COALESCE(rl.like_count, 0),
        'isLiked', EXISTS (
          SELECT 1
          FROM comment_likes cl
          WHERE cl.comment_id = r.id
            AND cl.user_id = ${userId}
        ),
        'userId', ru.id,
        'userUsername', ru.username,
        'userPfp', ru.pfp,
        'userPfpPreviewHash', ru.pfp_preview_hash,
        'userBanned', EXISTS (
          SELECT 1
          FROM user_roles
          WHERE user_roles.user_id = ru.id
            AND user_roles.role = 'banned'
        )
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
      comment.picture_id = ${pictureId}
      AND (
        (${commentId}::bigint IS NULL AND comment.is_reply = false)
        OR (comment.original_reply_to = ${commentId})
      )
      AND (${cursor}::bigint IS NULL OR ((${commentId}::bigint IS NULL AND comment.id < ${cursor}) OR comment.id > ${cursor}))

    ORDER BY
      comment.is_deleted DESC,
      CASE
        WHEN ${commentId}::bigint IS NULL THEN comment.id
        ELSE NULL
      END DESC,
      CASE
        WHEN ${commentId}::bigint IS NOT NULL THEN comment.id
        ELSE NULL
      END ASC

    LIMIT ${limit};
  `);
  return result.rows as unknown as pgComment[];
}
