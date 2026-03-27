'use server';

import { z } from 'zod';
import pgConnect from '@/lib/db/pgConnect';
import { pgComment } from '@/app/types/data/pgComment';
import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import sendNotification from '@/lib/services/notificationService';
import { ApiResponse } from '@/app/types/response';
import {
  createErrorResponse,
  createResponse,
} from '@/lib/utils/createResponse';
import { sessionUserIsActive } from '@/lib/services/auth/authPredicates';
import discordLogger from '@/lib/services/discordLogger';
import { generatePictureUrl } from '@/lib/pictures/generatePictureUrl';
import { generatePfpUrl } from '@/lib/utils/profileImages';

export type CommentPayload = {
  comment: string;
  pictureId: number;
  replyId?: number | null;
  editId?: number | null;
};

export default async function createEditComment(
  payload: CommentPayload,
): Promise<ApiResponse<pgComment | null>> {
  const { comment, pictureId, replyId, editId } = payload;

  const client = await pgConnect();
  const user = await getSessionUser();

  if (!sessionUserIsActive(user)) {
    return createErrorResponse('Not enough permissions for this action.');
  }

  const Data = z.object({
    comment: z
      .string()
      .min(2, { message: 'Comment should be at least two characters long' })
      .max(500, { message: 'Comment must be 500 or less characters long' }),
    pictureId: z.number(),
    replyId: z.number().optional(), // not always required
    editId: z.number().optional(), // not always required
  });

  const result = Data.safeParse({
    comment: comment,
    pictureId: pictureId,
    replyId: replyId, // not always required
    editId: editId, // not always required
  });

  if (!result.success) {
    return createErrorResponse(
      result.error.issues
        .map((issue) => {
          return issue.path + ' ' + issue.message;
        })
        .join(', '),
    );
  }

  try {
    let newComment: pgComment | null; // null because comment can be absent from the database when edited
    if (editId) {
      const checkUserRights = (
        await client.query(
          `
        SELECT EXISTS (
            SELECT 1
            FROM comments
            WHERE user_id = $1 AND id = $2
          ) AS exists;
       `,
          [user.id, editId],
        )
      ).rows[0]['exists'];
      if (!checkUserRights) {
        return createErrorResponse('Unauthorized to edit this comment');
      }
      newComment = (
        await client.query(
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
      return createResponse(newComment, 'Successfully edited the comment');
    } else {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const count = (
        await client.query(
          `
        SELECT COUNT(*)
        FROM comments
        WHERE user_id = $1
        AND created_at >= $2
        AND created_at <= NOW();
        `,
          [user.id, startOfDay],
        )
      ).rows[0]['count'];

      if (count >= 10) {
        return createErrorResponse('Please try again later');
      }

      const replyToCheck = replyId
        ? (
            await client.query(
              `
        SELECT COUNT(*)
        FROM comments
        WHERE id = $1 AND is_deleted = FALSE
        `,
              [replyId],
            )
          ).rows[0]['count'] != 0
        : true;

      if (!replyToCheck) {
        return createErrorResponse(
          "Comment you are trying to reply to doesn't exist",
        );
      }

      const picture = (
        await client.query(
          `SELECT user_id, image, storage_version FROM pictures WHERE id = $1`,
          [pictureId],
        )
      ).rows[0];

      newComment = (
        await client.query(
          `
        WITH RECURSIVE find_original AS (
          SELECT id, reply_to
          FROM comments
          WHERE id = $3
          UNION ALL
          SELECT c.id, c.reply_to
          FROM comments c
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
                  CASE WHEN $3 IS NULL THEN FALSE
                      ELSE TRUE
                  END)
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
          await client.query(`SELECT user_id FROM comments WHERE id = $1`, [
            replyId,
          ])
        ).rows[0];

      if (replyId && reply) {
        // This is a reply — notify the comment author (skip self-notifications)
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
                replyAuthorPfpUrl: generatePfpUrl(user.pfp, user.pfp_storage_version, 'small'),
              },
            },
          });
        }
      } else {
        // This is a top-level comment — notify the picture owner (skip self-notifications)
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
                commentAuthorPfpUrl: generatePfpUrl(user.pfp, user.pfp_storage_version, 'small'),
              },
            },
          });
        }
      }
      await discordLogger(
        'Comment created',
        `[${user.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${user.username}) wrote a [comment](${process.env.NEXT_PUBLIC_BASE_URL}/picture/${pictureId})`,
      );
      return createResponse(newComment, 'Successfully created a comment');
    }
  } catch (e) {
    console.log(e);
    return createErrorResponse('Error creating a new comment');
  }
}
