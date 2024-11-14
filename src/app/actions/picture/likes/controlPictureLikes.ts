"use server";

import { internal_checkAuth } from "@/lib/internalCheckAuth";
import logger from "@/lib/logger";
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
    const queryCheckExists = `
      SELECT EXISTS (
          SELECT 1
          FROM picture_likes
          WHERE picture_id = $1 AND user_id = $2
      ) AS exists;
    `;
    const values = [pictureId, user.id];

    const res = await client.query(queryCheckExists, values);
    const exists = res.rows[0].exists;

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
      result.result = "added";
    }
    return result;
  } catch (e) {
    result.result = "Picture like error: " + e;
    return result;
  }
}
