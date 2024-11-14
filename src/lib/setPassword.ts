import "server-only";

/* import bcrypt from "bcryptjs-react"; */
/* import isaac from "isaac" */
import pgConnect from "./pgConnect";
import logger from "@/lib/logger";
import bcrypt from "bcryptjs";

export default async function setPassword(userId: number, password: string) {
  const client = await pgConnect();

  /*   bcrypt.setRandomFallback((len) => {
    const buf = new Array(len);
    
    for (let i = 0; i < len; i++) {
      buf[i] = Math.floor(isaac.random() * 256);
    }
  
    return buf;
  });

  const hashedPassword = bcrypt.hashSync(password, 10) */

  const hashedPassword = bcrypt.hashSync(password, 13);

  await client.query(
    `
    UPDATE users SET password = $1, password_change_key = null WHERE id = $2
  `,
    [hashedPassword, userId],
  );

  logger.info(`${userId} | reset_password`);
}
