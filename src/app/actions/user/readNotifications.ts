"use server";

import { internal_checkAuth } from "@/lib/internalCheckAuth";
import pgConnect from "@/lib/pgConnect";

const readNotifications = async (id: number | null) => {
  const client = await pgConnect();
  const user = await internal_checkAuth();
  if (!user || user.status === "unverified" || user.status === "banned") return;
  await client.query(
    `UPDATE notifications SET seen = NOW() WHERE (id = $1 OR $1 IS NULL) AND user_id = $2`,
    [id, user.id],
  );
};

export default readNotifications;
