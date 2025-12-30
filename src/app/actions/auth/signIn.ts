"use server";

import dbConnect from "@/lib/db/dbConnect";
import { createNewSession } from "../../../lib/services/createNewSession";
import { z } from "zod";
import { headers } from "next/headers";
import pgConnect from "@/lib/db/pgConnect";
import logger from "@/lib/services/logger";
import bcrypt from "bcryptjs";
import { get } from "@vercel/edge-config";
import { internal_checkAuth } from "@/lib/services/internalCheckAuth";
import handleValidationError from "@/lib/utils/handleValidationError";
import axios from "axios";
import { createErrorResponse } from "@/lib/utils/createResponse";
import { redirect } from "next/navigation";

export type SignInPayload = {
  username: string;
  password: string;
  platform: string;
};

const allowedFields = [
  "username",
  "platform",
] as const;

export async function signIn(payload: SignInPayload) {
  let usernameToRedirect;

  try {
    const sign_in_temporarily_disabled = (await get(
      "sign_in_temporarily_disabled",
    )) as boolean;
    if (sign_in_temporarily_disabled) {
      return createErrorResponse("Please try again later.");
    }

    if (await internal_checkAuth()) {
      return createErrorResponse("Already signed in.");
    }
    await dbConnect();
    const client = await pgConnect();

    const { username, password, platform } = payload;
    
    const headersList = await headers();

    const ip = headersList.get("x-forwarded-for") || "127.0.0.1";

    const userDataResult = (await axios.get("http://ip-api.com/json/" + ip)).data;

    const location = userDataResult.city + ", " + userDataResult.country;

    const Data = z.object({
      platform: z.string().max(100),
      ip: z.string().max(100),
      username: z
        .string()
        .min(2, { message: "Login should be at least two characters long" })
        .max(75, { message: "Login must be 75 or less characters long" }),
      password: z
        .string()
        .min(2, { message: "Password should be at least two characters long" })
        .max(100, { message: "Password must be 100 or less characters long" }),
    });

    const validation = Data.safeParse({
      platform: platform,
      ip: ip,
      username: username,
      password: password,
    });

    if(!validation.success) {
      logger.info(`${username} | failed_sign_in`);
      const { root, fieldErrors } = handleValidationError(validation.error, allowedFields);
      return createErrorResponse(root, fieldErrors);
    }

    // Check if user exists
    const user = (
      await client.query(
        `SELECT id, username, email, password, status FROM users WHERE username = $1 OR email = $1`,
        [username],
      )
    ).rows[0];

    if (!user) {
      logger.info(`${username} | failed_sign_in`);
      return createErrorResponse(undefined, { username: "No user found" });
    }

    if (user.status === "banned") {
      logger.info(`${username} | failed_sign_in`);
      return createErrorResponse(undefined, { username: "You were banned. Contact support@simpictures.com for more info." });
    }

    // TODO: cooldown by ip and user id

    const passwordMatches = bcrypt.compareSync(password, user.password);

    if (!passwordMatches) {
      await client.query(
        `INSERT INTO login_attempts (ip, location, platform, user_id, successful) VALUES ($1, $2, $3, $4, false)`,
        [ip, location, platform, user.id],
      );
      logger.info(`${username} | failed_sign_in`);
      return createErrorResponse(undefined, { password: "Incorrect password" });
    }

    await client.query(
      `INSERT INTO login_attempts (ip, location, platform, user_id, successful) VALUES ($1, $2, $3, $4, true)`,
      [ip, location, platform, user.id],
    );

    await createNewSession(user.id, platform);

    logger.info(`${username} | sign_in`);

    usernameToRedirect = user.username;
  } catch (e) {
    console.log("Failed to sign in", e);
    return createErrorResponse("Unexpected error.")
  }

  redirect(`/member/${usernameToRedirect}`);
}
