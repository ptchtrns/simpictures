"use server";

import { internal_checkAuth } from "@/lib/internalCheckAuth";
import logger from "@/lib/logger";
import sendNotification from "@/lib/notificationsControl";
import pgConnect from "@/lib/pgConnect";

export default async function controlCommentLikes(commentId: number) {
  const user = await internal_checkAuth();

  const client = await pgConnect();

  const result = {
    result: "",
  };

  if (!user) {
    result.result = "No user";
    return result;
  }

  try {
    const commentExists = (
      await client.query(
        `
      SELECT EXISTS (
          SELECT 1
          FROM comments
          WHERE id = $1 AND is_deleted = false
      ) AS exists;
    `,
        [commentId],
      )
    ).rows[0].exists;

    if (!commentExists) {
      result.result = "No such comment";
      return result;
    }

    const comment = (
      await client.query(
        `SELECT user_id, picture_id FROM comments WHERE id = $1`,
        [commentId],
      )
    ).rows[0];
    const picture = (
      await client.query(`SELECT image FROM pictures WHERE id = $1`, [
        comment.picture_id,
      ])
    ).rows[0];

    const likeExists = (
      await client.query(
        `
      SELECT EXISTS (
          SELECT 1
          FROM comment_likes
          WHERE comment_id = $1 AND user_id = $2
      ) AS exists;
    `,
        [commentId, user.id],
      )
    ).rows[0].exists;

    if (likeExists) {
      await client.query(
        `DELETE FROM comment_likes WHERE comment_id = $1 AND user_id = $2`,
        [commentId, user.id],
      );
      logger.info(
        `${user.username} | comment_like_added | picture_id ${commentId}`,
      );
      result.result = "removed";
    } else {
      await client.query(
        `INSERT INTO comment_likes (comment_id, user_id) VALUES ($1, $2)`,
        [commentId, user.id],
      );
      logger.info(
        `${user.username} | comment_like_added | picture_id ${commentId}`,
      );

      const currentCount = (
        await client.query(
          `
        SELECT COUNT(*)
        FROM comment_likes
        WHERE comment_id = $1
      `,
          [commentId],
        )
      ).rows[0]["count"];

      if (
        currentCount == 1 &&
        !(
          await client.query(
            `
        SELECT EXISTS (
            SELECT 1
            FROM notifications
            WHERE instance = $1 AND codename = $2
        ) AS exists;
      `,
            [commentId, "comment_like"],
          )
        ).rows[0]["exists"]
      ) {
        await sendNotification(
          comment.user_id,
          `${process.env.NEXT_PUBLIC_BASE_URL}/picture/${comment.picture_id}`,
          commentId,
          "Someone liked your comment!",
          "comment_like",
          `https://d1ikoftgz8tdc3.cloudfront.net/${picture.image}.jpg`,
        );
      }

      result.result = "added";
    }
    return result;
  } catch (e) {
    result.result = "Picture like error: " + e;
    return result;
  }
}
