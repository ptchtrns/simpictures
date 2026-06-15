import 'server-only';

import discordLogger from '@/services/discordLogger.service';
import sendNotification from '@/services/notification.service';
import { generatePfpUrl, generatePictureUrl } from '@simpictures/shared';
import { ok, err } from '@/lib/utils/result';
import { getConfig } from '@/lib/config';
import type { pgComment } from '@/types/data/pgComment';
import type SessionUser from '@/types/SessionUser';
import { selectPictureById } from '@/db/queries/pictures';
import {
  selectCommentOwnership,
  updateCommentContent,
  selectCommentCountToday,
  selectCommentExists,
  insertCommentWithOriginalReplyTo,
  selectCommentUserId,
  selectCommentForDelete,
  updateCommentDeleted,
  selectCommentWithUser,
  selectCommentLikeExists,
  deleteCommentLike,
  insertCommentLike,
  selectCommentLikeCount,
  selectCommentLikedUsers,
  selectComments,
} from '@/db/queries/comments';

export async function editComment(
  editId: number,
  pictureId: number,
  comment: string,
  user: SessionUser,
) {
  const [configError, config] = getConfig();
  if (configError) return err({ reason: 'Config' as const });

  const canEdit = await selectCommentOwnership(user.id, editId);
  if (!canEdit) return err({ reason: 'Forbidden' as const });

  const newComment = await updateCommentContent(
    editId,
    comment,
    new Date().toISOString(),
  );

  await discordLogger(
    'Comment edited',
    `[${user.username}](${config.NEXT_PUBLIC_BASE_URL}/member/${user.username}) edited a [comment](${config.NEXT_PUBLIC_BASE_URL}/picture/${pictureId})`,
  );

  return ok(newComment as pgComment);
}

export async function createComment(
  {
    comment,
    pictureId,
    replyId,
  }: { comment: string; pictureId: number; replyId?: number },
  user: SessionUser,
) {
  const [configError, config] = getConfig();
  if (configError) return err({ reason: 'Config' as const });

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const count = await selectCommentCountToday(user.id, startOfDay);

  if (count >= 10) return err({ reason: 'RateLimitExceeded' as const });

  if (replyId) {
    const replyExists = await selectCommentExists(replyId);
    if (!replyExists) return err({ reason: 'ReplyNotFound' as const });
  }

  const picture = await selectPictureById(pictureId);

  const newComment = await insertCommentWithOriginalReplyTo(
    user.id,
    pictureId,
    replyId ?? null,
    comment,
  );

  if (replyId) {
    const reply = await selectCommentUserId(replyId);
    if (reply && reply.userId !== user.id) {
      await sendNotification({
        userId: reply.userId,
        codename: 'reply',
        instance: newComment?.id ?? 0,
        data: {
          panel: {
            text: `${user.username} replied to your comment!`,
            link: `/picture/${pictureId}`,
            imageUrl: generatePictureUrl(
              (picture?.storageVersion ?? 1) as 1 | 2,
              picture?.image ?? '',
              'small',
            ),
          },
          email: {
            imageUrl: generatePictureUrl(
              (picture?.storageVersion ?? 1) as 1 | 2,
              picture?.image ?? '',
              'full',
            ),
            pictureUrl: `https://simpictures.com/picture/${pictureId}`,
            replyContent: comment,
            replyAuthorUsername: user.username,
            replyAuthorPfpUrl: generatePfpUrl(
              user.pfp,
              user.pfpStorageVersion,
              'small',
            ),
          },
        },
      });
    }
  } else {
    if (picture && picture.userId !== user.id) {
      await sendNotification({
        userId: picture.userId,
        codename: 'comment',
        instance: newComment?.id ?? 0,
        data: {
          panel: {
            text: `${user.username} left a comment under your picture!`,
            link: `/picture/${pictureId}`,
            imageUrl: generatePictureUrl(
              picture.storageVersion as 1 | 2,
              picture.image,
              'full',
            ),
          },
          email: {
            imageUrl: generatePictureUrl(
              picture.storageVersion as 1 | 2,
              picture.image,
              'small',
            ),
            pictureUrl: `https://simpictures.com/picture/${pictureId}`,
            commentContent: comment,
            commentAuthorUsername: user.username,
            commentAuthorPfpUrl: generatePfpUrl(
              user.pfp,
              user.pfpStorageVersion,
              'small',
            ),
          },
        },
      });
    }
  }

  await discordLogger(
    'Comment created',
    `[${user.username}](${config.NEXT_PUBLIC_BASE_URL}/member/${user.username}) wrote a [comment](${config.NEXT_PUBLIC_BASE_URL}/picture/${pictureId})`,
  );

  return ok(newComment);
}

export async function deleteComment(commentId: number, user: SessionUser) {
  const [configError, config] = getConfig();
  if (configError) return err({ reason: 'Config' as const });

  const commentRow = await selectCommentForDelete(user.id, commentId);

  if (!commentRow) return err({ reason: 'CommentNotFound' as const });
  if (!commentRow.canDelete) return err({ reason: 'Forbidden' as const });

  await updateCommentDeleted(commentId);

  await discordLogger(
    'Comment deleted',
    `[${user.username}](${config.NEXT_PUBLIC_BASE_URL}/member/${user.username}) deleted a comment on [picture](${config.NEXT_PUBLIC_BASE_URL}/picture/${commentRow.pictureId})`,
  );

  return ok(undefined);
}

export async function toggleCommentLike(commentId: number, user: SessionUser) {
  const commentExists = await selectCommentExists(commentId);
  if (!commentExists) return err({ reason: 'CommentNotFound' as const });

  const comment = await selectCommentWithUser(commentId);
  const picture = comment ? await selectPictureById(comment.pictureId) : null;

  const likeExists = await selectCommentLikeExists(commentId, user.id);

  let action: 'removed' | 'added';

  if (likeExists) {
    await deleteCommentLike(commentId, user.id);
    action = 'removed';
  } else {
    await insertCommentLike(commentId, user.id);

    const currentCount = await selectCommentLikeCount(commentId);

    if (currentCount == 1 && comment && picture) {
      await sendNotification({
        userId: comment.userId,
        codename: 'comment_like',
        instance: commentId,
        data: {
          panel: {
            text: 'Someone liked your comment!',
            link: `/picture/${comment.pictureId}`,
            imageUrl: generatePictureUrl(
              picture.storageVersion as 1 | 2,
              picture.image,
              'full',
            ),
          },
          email: {
            imageUrl: generatePictureUrl(
              picture.storageVersion as 1 | 2,
              picture.image,
              'small',
            ),
            pictureUrl: `https://simpictures.com/picture/${comment.pictureId}`,
            commentAuthorUsername: comment.username,
            commentAuthorPfpUrl: comment.pfp ?? '',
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
  const commentExists = await selectCommentExists(commentId);
  if (!commentExists) return err({ reason: 'CommentNotFound' as const });

  const likedUsers = await selectCommentLikedUsers(commentId);
  return ok(likedUsers);
}

export async function getComments(
  pictureId: number,
  commentId: number | null,
  cursor: number | null,
  userId: number | null,
) {
  const step = commentId ? 3 : 2;
  const rows = await selectComments(
    pictureId,
    step + 1,
    userId,
    cursor,
    commentId,
  );

  const hasMore = rows.length > step;
  if (hasMore) rows.pop();
  const lastRow = rows[rows.length - 1];
  const nextCursor = lastRow ? (lastRow.id as number) : undefined;

  const updatedComments = rows.map((comment) => {
    let newComment = comment;
    if (comment.userStatus === 'banned') {
      newComment = {
        ...newComment,
        userUsername: 'banned',
        userPfp: null,
        userPfpPreviewHash: null,
      };
    }
    if (comment.reply && comment.reply.userStatus === 'banned') {
      newComment = {
        ...newComment,
        reply: {
          ...comment.reply,
          userUsername: 'banned',
          userPfp: null,
          userPfpPreviewHash: null,
        },
      };
    }
    return newComment;
  });

  return ok({ rows: updatedComments, cursor: nextCursor, more: hasMore });
}
