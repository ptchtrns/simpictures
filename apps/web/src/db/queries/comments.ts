import 'server-only';

import { and, desc, eq, sql } from 'drizzle-orm';

import type { pgComment } from '@/app/types/data/pgComment';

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
      created_at: comments.createdAt,
      user_id: comments.userId,
      reply_to: comments.replyTo,
      original_reply_to: comments.originalReplyTo,
      content: comments.content,
      updated_at: comments.updatedAt,
      is_deleted: comments.isDeleted,
    });

  if (!updated) return null;

  const [usr] = await db
    .select({ username: users.username, pfp: users.pfp })
    .from(users)
    .where(eq(users.id, updated.user_id))
    .limit(1);

  return {
    ...updated,
    user_username: usr?.username ?? '',
    user_pfp: usr?.pfp ?? null,
    like_count: 0,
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
      ic.id, ic.created_at,
      usr.username AS user_username,
      usr.pfp AS user_pfp,
      ic.reply_to, ic.original_reply_to, ic.content, ic.updated_at, ic.is_deleted,
      0 AS like_count
    FROM inserted_comment ic
    JOIN users usr ON ic.user_id = usr.id
  `);
  return (result.rows[0] as unknown as pgComment) ?? null;
}

export async function selectCommentUserId(
  commentId: number,
): Promise<{ user_id: number } | null> {
  const result = await db
    .select({ user_id: comments.userId })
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
      picture_id: comments.pictureId,
      can_delete: sql<boolean>`${comments.userId} = ${userId}`,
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
      user_id: comments.userId,
      picture_id: comments.pictureId,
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
      pfp_preview_hash: users.pfpPreviewHash,
      pfp_storage_version: users.pfpStorageVersion,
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
          AND comment_likes.user_id = ${userId}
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
            AND cl.user_id = ${userId}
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
