"use server";

import { internal_checkAuth } from "@/lib/internalCheckAuth";
import pgConnect from "@/lib/pgConnect";

/**
 *
 * @returns {Promise<{current: number, limit: number}>} An object containing the number of pictures uploaded this month and the monthly limit.
 */
export default async function uploadLimit() {
  const user = await internal_checkAuth();

  const client = await pgConnect();

  if (!user) return { current: 0, limit: 0 };

  /*   const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0); */

  const current = (
    await client.query(
      `
    SELECT COUNT(*)
    FROM pictures
    WHERE user_id = $1
    AND is_published = FALSE
    AND moderation_status IS NULL;
    `,
      [user.id],
    )
  ).rows[0]["count"];

  const limit = (
    await client.query(
      `
    SELECT submissions_limit
    FROM users
    WHERE id = $1;
    `,
      [user.id],
    )
  ).rows[0]["submissions_limit"];

  return { current: current, limit: limit };
}
