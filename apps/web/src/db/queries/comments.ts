import 'server-only';

import { alias } from 'drizzle-orm/pg-core';
import { and, asc, desc, eq, gt, lt, or, sql } from 'drizzle-orm';
import { USER_ROLE, type UserRole } from '@simpictures/shared';

import { db } from '../index';
import { commentLikes, comments, userRoles, users } from '../schema';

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
) {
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
  };
}

export async function selectCommentCountToday(
  userId: number,
  startOfDay: Date,
): Promise<number> {
  const result = await db
    .select({ count: sql<number>`COUNT(*)::int` })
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

/*
 * A reply's `originalReplyTo` always already holds the flattened root of its
 * own thread, so replying to any existing comment only needs one lookup: use
 * the parent's originalReplyTo if it has one (parent is itself a reply), else
 * the parent's own id (parent is top-level).
 */
export async function insertCommentWithOriginalReplyTo(
  userId: number,
  pictureId: number,
  replyId: number | null,
  content: string,
) {
  let originalReplyTo: number | null = null;

  if (replyId !== null) {
    const [parent] = await db
      .select({
        id: comments.id,
        originalReplyTo: comments.originalReplyTo,
      })
      .from(comments)
      .where(eq(comments.id, replyId))
      .limit(1);
    originalReplyTo = parent?.originalReplyTo ?? parent?.id ?? null;
  }

  const [inserted] = await db
    .insert(comments)
    .values({
      userId,
      pictureId,
      replyTo: replyId,
      originalReplyTo,
      content,
      updatedAt: null,
      isDeleted: false,
      isReply: replyId !== null,
    })
    .returning({
      id: comments.id,
      createdAt: comments.createdAt,
      replyTo: comments.replyTo,
      originalReplyTo: comments.originalReplyTo,
      content: comments.content,
      updatedAt: comments.updatedAt,
      isDeleted: comments.isDeleted,
    });

  if (!inserted) return null;

  const [usr] = await db
    .select({ username: users.username, pfp: users.pfp })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return {
    ...inserted,
    userUsername: usr?.username ?? '',
    userPfp: usr?.pfp ?? null,
    likeCount: 0,
  };
}

export type InsertedComment = NonNullable<
  Awaited<ReturnType<typeof insertCommentWithOriginalReplyTo>>
>;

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
    .select({ count: sql<number>`COUNT(*)::int` })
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

/*
 * One row per top-level comment or per reply (depending on commentId),
 * including the earliest reply preview via a LATERAL join so the UI can show
 * a peek of the first reply without a second round trip.
 */
function selectCommentRows(
  pictureId: number,
  limit: number,
  userId: number | null,
  cursor: number | null,
  commentId: number | null,
) {
  const commentUser = alias(users, 'comment_user');
  const replyComment = alias(comments, 'reply_comment');
  const replyUser = alias(users, 'reply_user');

  const likeCountsSq = db
    .select({
      commentId: commentLikes.commentId,
      likeCount: sql<number>`COUNT(*)::int`.as('like_count'),
    })
    .from(commentLikes)
    .groupBy(commentLikes.commentId)
    .as('like_counts');

  const replyCountsSq = db
    .select({
      originalReplyTo: comments.originalReplyTo,
      replyCount: sql<number>`COUNT(*)::int`.as('reply_count'),
    })
    .from(comments)
    .groupBy(comments.originalReplyTo)
    .as('reply_counts');

  const replyLikeCountsSq = db
    .select({
      commentId: commentLikes.commentId,
      likeCount: sql<number>`COUNT(*)::int`.as('reply_like_count'),
    })
    .from(commentLikes)
    .groupBy(commentLikes.commentId)
    .as('reply_like_counts');

  const replyPreviewSq = db
    .select({
      id: replyComment.id,
      createdAt: replyComment.createdAt,
      updatedAt: replyComment.updatedAt,
      content: replyComment.content,
      isDeleted: replyComment.isDeleted,
      originalReplyTo: replyComment.originalReplyTo,
      likeCount: sql<number>`COALESCE(${replyLikeCountsSq.likeCount}, 0)`.as(
        'reply_preview_like_count',
      ),
      isLiked: sql<boolean>`EXISTS (
        SELECT 1 FROM ${commentLikes}
        WHERE ${commentLikes.commentId} = ${replyComment.id}
          AND ${commentLikes.userId} = ${userId}
      )`.as('reply_preview_is_liked'),
      userId: sql<number>`${replyUser.id}`.as('reply_preview_user_id'),
      userUsername: replyUser.username,
      userPfp: replyUser.pfp,
      userPfpPreviewHash: replyUser.pfpPreviewHash,
      userBanned: sql<boolean>`EXISTS (
        SELECT 1 FROM ${userRoles}
        WHERE ${userRoles.userId} = ${replyUser.id}
          AND ${userRoles.role} = ${USER_ROLE.BANNED}
      )`.as('reply_preview_user_banned'),
    })
    .from(replyComment)
    .leftJoin(replyUser, eq(replyComment.userId, replyUser.id))
    .leftJoin(
      replyLikeCountsSq,
      eq(replyComment.id, replyLikeCountsSq.commentId),
    )
    .where(eq(replyComment.originalReplyTo, comments.id))
    .orderBy(asc(replyComment.id))
    .limit(1)
    .as('reply_preview');

  const scopeClause = or(
    commentId === null ? eq(comments.isReply, false) : sql`false`,
    commentId !== null ? eq(comments.originalReplyTo, commentId) : sql`false`,
  );

  const cursorClause =
    cursor === null
      ? undefined
      : commentId === null
        ? lt(comments.id, cursor)
        : gt(comments.id, cursor);

  return db
    .select({
      id: comments.id,
      createdAt: comments.createdAt,
      updatedAt: comments.updatedAt,
      userId: commentUser.id,
      userUsername: commentUser.username,
      userPfp: commentUser.pfp,
      userPfpPreviewHash: commentUser.pfpPreviewHash,
      userPfpStorageVersion: sql<1 | 2>`${commentUser.pfpStorageVersion}`,
      userBanned: sql<boolean>`EXISTS (
        SELECT 1 FROM ${userRoles}
        WHERE ${userRoles.userId} = ${commentUser.id}
          AND ${userRoles.role} = ${USER_ROLE.BANNED}
      )`,
      userRoles: sql<UserRole[]>`COALESCE((
        SELECT ARRAY_AGG(${userRoles.role})::text[]
        FROM ${userRoles}
        WHERE ${userRoles.userId} = ${commentUser.id}
      ), '{}')`,
      userHiddenBadgeRoles: sql<UserRole[]>`COALESCE((
        SELECT ARRAY_AGG(${userRoles.role})::text[]
        FROM ${userRoles}
        WHERE ${userRoles.userId} = ${commentUser.id}
          AND ${userRoles.badgeHidden}
      ), '{}')`,
      isReply: comments.isReply,
      content: comments.content,
      isDeleted: comments.isDeleted,
      likeCount: sql<number>`COALESCE(${likeCountsSq.likeCount}, 0)`,
      replyCount: sql<number>`COALESCE(${replyCountsSq.replyCount}, 0)`,
      isLiked: sql<boolean>`EXISTS (
        SELECT 1 FROM ${commentLikes}
        WHERE ${commentLikes.commentId} = ${comments.id}
          AND ${commentLikes.userId} = ${userId}
      )`,
      replyId: replyPreviewSq.id,
      replyCreatedAt: replyPreviewSq.createdAt,
      replyUpdatedAt: replyPreviewSq.updatedAt,
      replyContent: replyPreviewSq.content,
      replyIsDeleted: replyPreviewSq.isDeleted,
      replyOriginalReplyTo: replyPreviewSq.originalReplyTo,
      replyLikeCount: replyPreviewSq.likeCount,
      replyIsLiked: replyPreviewSq.isLiked,
      replyUserId: replyPreviewSq.userId,
      replyUserUsername: replyPreviewSq.userUsername,
      replyUserPfp: replyPreviewSq.userPfp,
      replyUserPfpPreviewHash: replyPreviewSq.userPfpPreviewHash,
      replyUserBanned: replyPreviewSq.userBanned,
    })
    .from(comments)
    .leftJoin(commentUser, eq(comments.userId, commentUser.id))
    .leftJoin(likeCountsSq, eq(comments.id, likeCountsSq.commentId))
    .leftJoin(
      replyCountsSq,
      eq(comments.originalReplyTo, replyCountsSq.originalReplyTo),
    )
    .leftJoinLateral(replyPreviewSq, eq(comments.isReply, false))
    .where(and(eq(comments.pictureId, pictureId), scopeClause, cursorClause))
    .orderBy(commentId === null ? desc(comments.id) : asc(comments.id))
    .limit(limit);
}

type RawCommentRow = Awaited<ReturnType<typeof selectCommentRows>>[number];

function toCommentRow(row: RawCommentRow) {
  return {
    id: row.id,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    userId: row.userId,
    userUsername: row.userUsername,
    userPfp: row.userPfp,
    userPfpPreviewHash: row.userPfpPreviewHash,
    userPfpStorageVersion: row.userPfpStorageVersion,
    userBanned: row.userBanned,
    userRoles: row.userRoles,
    userHiddenBadgeRoles: row.userHiddenBadgeRoles,
    isReply: row.isReply,
    content: row.content,
    isDeleted: row.isDeleted,
    likeCount: row.likeCount,
    replyCount: row.replyCount,
    isLiked: row.isLiked,
    reply:
      row.replyId == null
        ? undefined
        : {
            id: row.replyId,
            createdAt: row.replyCreatedAt,
            updatedAt: row.replyUpdatedAt,
            content: row.replyContent,
            isDeleted: row.replyIsDeleted,
            originalReplyTo: row.replyOriginalReplyTo,
            likeCount: row.replyLikeCount,
            isLiked: row.replyIsLiked,
            userId: row.replyUserId,
            userUsername: row.replyUserUsername,
            userPfp: row.replyUserPfp,
            userPfpPreviewHash: row.replyUserPfpPreviewHash,
            userBanned: row.replyUserBanned,
          },
  };
}

export type CommentRow = ReturnType<typeof toCommentRow>;

export async function selectComments(
  pictureId: number,
  limit: number,
  userId: number | null,
  cursor: number | null,
  commentId: number | null,
): Promise<CommentRow[]> {
  const rows = await selectCommentRows(
    pictureId,
    limit,
    userId,
    cursor,
    commentId,
  );
  return rows.map(toCommentRow);
}
