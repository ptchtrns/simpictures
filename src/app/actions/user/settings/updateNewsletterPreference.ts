"use server";

import { internal_checkAuth } from "@/lib/services/internalCheckAuth";
import logger from "@/lib/services/logger";
import pgConnect from "@/lib/db/pgConnect";

const updateNewsletterPreference = async (
  prevState: { message: string },
  formData: FormData,
) => {
  const client = await pgConnect();
  const user = await internal_checkAuth();

  if (!user) return { message: "Not authenticated" };

  if (user.status === "banned") return { message: "Not authorized" };

  const newValue = formData.get("newsletter") === "on";

  logger.info(`${user.username} | newsletter_preference_change`);

  await client.query(`UPDATE users SET newsletter = $1 WHERE id = $2`, [
    newValue,
    user.id,
  ]);
  return { message: "" };
};

export default updateNewsletterPreference;
