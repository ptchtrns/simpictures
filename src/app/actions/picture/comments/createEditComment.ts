"use server";

import { z } from "zod";
import pgConnect from "@/lib/pgConnect";
import { pgComment } from "@/app/types/data/pgComment";
import logger from "@/lib/logger";
import { internal_checkAuth } from "@/lib/internalCheckAuth";
import sendNotification from "@/lib/notificationsControl";

export type CommentFormResponse = {
  comment: pgComment | null;
  error: string;
  message: string;
}

export default async function createEditComment(
  formData: FormData,
): Promise<CommentFormResponse> {
  const response: CommentFormResponse = {
    comment: null,
    error: "",
    message: "",
  };
  
  const client = await pgConnect();
  const comment: string = formData.get("comment") as string;
  const pictureId: number = Number(formData.get("picture_id"));
  const replyId: number = Number(formData.get("reply_to_id"));
  const editId: number = Number(formData.get("edit_id"));

  const user = await internal_checkAuth();

  if (!user || user.status === "unverified" || user.status === "banned") {
    response.error = "User not verified";
    return { ...response };
  }

  const Data = z.object({
    comment: z
      .string()
      .min(2, { message: "Comment should be at least two characters long" })
      .max(500, { message: "Comment must be 500 or less characters long" }),
    pictureId: z.number(),
    replyId: z.number(), // not always required
    editId: z.number(), // not always required
  });

  const result = Data.safeParse({
    comment: comment,
    pictureId: pictureId,
    replyId: replyId, // not always required
    editId: editId, // not always required
  });
  
  if (!result.success) {
    // result.error is a ZodError
    response.error = result.error.issues.map(issue => issue.message).join(", ");
    return { ...response };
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
      ).rows[0]["exists"];
      if (!checkUserRights) {
        response.error = "Unauthorized to edit this comment";
        return { ...response };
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
      logger.info(`${user.username} | comment_created | picture_id ${pictureId}`);
      response.comment = newComment;
      response.message = "Successfully edited the comment";
      return { ...response };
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
      ).rows[0]["count"];

      if (count >= 10) {
        response.error = "Please try again later";
        return { ...response };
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
          ).rows[0]["count"] != 0
        : true;

      if (!replyToCheck) {
        response.error = "Comment you are trying to reply to doesn't exist";
        return { ...response };
      }

      const picture = (
        await client.query(
          `SELECT user_id, image FROM pictures WHERE id = $1`,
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
      if (replyId && reply.user_id != user.id) {
        await sendNotification(
          reply.user_id,
          `/picture/${pictureId}`,
          newComment?.id ?? null,
          `${user.username} replied to your comment!`,
          "reply",
          `https://d1ikoftgz8tdc3.cloudfront.net/${picture.image}.jpg`,
        );
      } else if (picture.user_id != user.id && reply.user_id != user.id) {
        await sendNotification(
          picture.user_id,
          `/picture/${pictureId}`,
          newComment?.id ?? null,
          `${user.username} left a comment under your picture!`,
          "comment",
          `https://d1ikoftgz8tdc3.cloudfront.net/${picture.image}.jpg`,
        );
      }
      logger.info(`${user.username} | comment_created | picture_id ${pictureId}`);
      response.comment = newComment;
      response.message = "Successfully created a comment";
      return { ...response };
    }
  } catch (e) {
    response.error = "Error creating a new comment";
    console.log(e);
    return { ...response };
  }
}
