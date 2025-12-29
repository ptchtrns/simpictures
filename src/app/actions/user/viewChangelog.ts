"use server";

import { internal_checkAuth } from "@/lib/services/internalCheckAuth";
import pgConnect from "@/lib/db/pgConnect";

const viewChangelog = async () => {
  const client = await pgConnect();
  const user = await internal_checkAuth();

  if (!user) return;

  await client.query(`UPDATE users SET changelog_viewed = TRUE WHERE id = $1`, [
    user.id,
  ]);

  return;
};

export default viewChangelog;
