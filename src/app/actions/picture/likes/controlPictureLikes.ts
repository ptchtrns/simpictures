"use server";

import { internal_checkAuth } from "@/lib/internalCheckAuth";
import logger from "@/lib/logger";
import sendNotification from "@/lib/notificationsControl";
import pgConnect from "@/lib/pgConnect";

export default async function controlPictureLikes(pictureId: number) {
  const user = await internal_checkAuth();

  const client = await pgConnect();

  const result = {
    result: "",
  };

  if (!user) {
    result.result = "No user";
    return result;
  }

  if (user.status === "banned" || user.status === "unverified") {
    result.result = "User is not verified or is banned";
    return result;
  }

  try {
    const res = await client.query(
      `
      SELECT EXISTS (
          SELECT 1
          FROM picture_likes
          WHERE picture_id = $1 AND user_id = $2
      ) AS exists;
    `,
      [pictureId, user.id],
    );
    const exists = res.rows[0].exists;

    const picture = (
      await client.query(`SELECT image, user_id FROM pictures WHERE id = $1`, [
        pictureId,
      ])
    ).rows[0];

    if (exists) {
      await client.query(
        `DELETE FROM picture_likes WHERE picture_id = $1 AND user_id = $2`,
        [pictureId, user.id],
      );
      logger.info(
        `${user.username} | picture_like_removed | picture_id ${pictureId}`,
      );
      result.result = "removed";
    } else {
      await client.query(
        `INSERT INTO picture_likes (picture_id, user_id) VALUES ($1, $2)`,
        [pictureId, user.id],
      );
      logger.info(
        `${user.username} | picture_like_added | picture_id ${pictureId}`,
      );

      const currentCount = (
        await client.query(
          `
        SELECT COUNT(*)
        FROM picture_likes
        WHERE picture_id = $1
      `,
          [pictureId],
        )
      ).rows[0]["count"];

      if (
        currentCount == 5 &&
        !(
          await client.query(
            `
        SELECT EXISTS (
            SELECT 1
            FROM notifications
            WHERE instance = $1 AND codename = $2
        ) AS exists;
      `,
            [pictureId, "picture_like_5"],
          )
        ).rows[0]["exists"]
      ) {
        await sendNotification(
          picture.user_id,
          `${process.env.NEXT_PUBLIC_BASE_URL}/picture/${pictureId}`,
          pictureId,
          "Your picture got 5 likes!",
          "picture_like_5",
          `https://d1ikoftgz8tdc3.cloudfront.net/${picture.image}.jpg`,
        );
      } else if (
        currentCount == 15 &&
        !(
          await client.query(
            `
        SELECT EXISTS (
            SELECT 1
            FROM notifications
            WHERE instance = $1 AND codename = $2
        ) AS exists;
      `,
            [pictureId, "picture_like_15"],
          )
        ).rows[0]["exists"]
      ) {
        await sendNotification(
          picture.user_id,
          `${process.env.NEXT_PUBLIC_BASE_URL}/picture/${pictureId}`,
          pictureId,
          "Your picture got 15 likes!",
          "picture_like_15",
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
