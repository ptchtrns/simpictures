"use server";

import { getSessionUser } from "@/lib/services/auth/getSessionUser";
import pgConnect from "@/lib/db/pgConnect";

const viewChangelog = async () => {
  const client = await pgConnect();
  const user = await getSessionUser();

  if (!user) return;

  await client.query(`UPDATE users SET changelog_viewed = TRUE WHERE id = $1`, [
    user.id,
  ]);

  return;
};

export default viewChangelog;
