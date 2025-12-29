import "server-only";

import pgConnect from "../db/pgConnect";
import logger from "@/lib/services/logger";
import bcrypt from "bcryptjs";

export default async function setPassword(userId: number, password: string) {
  const client = await pgConnect();

  const hashedPassword = bcrypt.hashSync(password, 13);

  await client.query(
    `
    UPDATE users SET password = $1, password_change_key = null WHERE id = $2
  `,
    [hashedPassword, userId],
  );

  logger.info(`${userId} | reset_password`);
}
