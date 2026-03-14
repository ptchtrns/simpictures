import "server-only";

import pgConnect from "@/lib/db/pgConnect";

/**
 *
 * A function, which checks whether a user is authorised or not
 *
 * @returns false or _id
 */

export async function checkSessionValidities(userId: number) {
  const client = await pgConnect();
  try {
    await client.query(
      `DELETE FROM sessions WHERE user_id = $1 AND until < NOW()`,
      [userId],
    );
  } catch (error) {
    console.log(error);
    return false;
  }
}
