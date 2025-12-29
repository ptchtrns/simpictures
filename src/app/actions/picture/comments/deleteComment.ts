"use server";

import { internal_checkAuth } from "@/lib/services/internalCheckAuth";
import logger from "@/lib/services/logger";
import pgConnect from "@/lib/db/pgConnect";

export default async function deleteComment(commentId: number) {
  const user = await internal_checkAuth();
  const client = await pgConnect();

  const result = {
    result: "",
  };

  try {
    if (!user || user.status === "unverified" || user.status === "banned") {
      result.result = "Unauthorized to delete this comment";
      return result;
    }
    const rightToDelete = (
      await client.query(
        `
        SELECT EXISTS (
          SELECT 1
          FROM comments
          WHERE user_id = $1 AND id = $2
        ) AS exists;
      `,
        [user?.id, commentId],
      )
    ).rows[0]["exists"];
    if (!rightToDelete) {
      result.result = "Unauthorized to delete this comment";
      return result;
    }
    await client.query(
      `
      UPDATE comments SET is_deleted = true, updated_at = null, content = '' WHERE id = $1
      `,
      [commentId],
    );
    logger.info(`${user.username} | comment_deleted | comment_id ${commentId}`);
    result.result = "success";
    return result;
  } catch (e) {
    result.result = "Error deleting a comment: " + e;
    console.log(result);
    return result;
  }
}
