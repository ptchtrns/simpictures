"use server";

import dbConnect from "@/lib/dbConnect";
import { createNewSession } from "../../../lib/createNewSession";
import { z } from "zod";
import { headers } from "next/headers";
import pgConnect from "@/lib/pgConnect";
import resetFields from "@/lib/resetFields";
import { verify } from "hcaptcha";
import logger from "@/lib/logger";
import bcrypt from "bcryptjs";
import { get } from "@vercel/edge-config";
import { internal_checkAuth } from "@/lib/internalCheckAuth";
import handleValidationError from "@/lib/handleValidationError";
import discordLogger from "@/lib/discordLogger";

/**
 *
 * Login function
 *
 * Processes form on /auth/sign-in page
 *
 * Validates and checks username and password
 *
 * Returns values of username: 'something' and password: 'something'
 *
 * If a value is '', it meas that there isn't any problem with it. In other cases, it is an error
 *
 * After checking the form, this function generates a session
 *
 * @returns errors, '' means no error
 *
 */

export async function signIn(
  prevState: {
    message: string;
    captcha: string;
    username: string;
    password: string;
  },
  formData: FormData,
) {
  let nextState = resetFields(prevState);

  const sign_in_temporarily_disabled = (await get(
    "sign_in_temporarily_disabled",
  )) as boolean;
  if (sign_in_temporarily_disabled) {
    nextState.message =
      "Sign in is temporarilty disabled. Please try again a bit later.";
    return { ...nextState };
  }

  try {
    if (await internal_checkAuth()) {
      nextState.username = "You are already signed in";
      return { ...nextState };
    }
    await dbConnect();
    const client = await pgConnect();

    const platform: string = formData.get("platform") as string;

    const headersList = await headers();

    const ip = headersList.get("x-forwarded-for") || "121.0.0.1";

    const userData = await fetch("http://ip-api.com/json/" + ip);

    const userDataResult = await userData.json();

    const location = userDataResult.city + ", " + userDataResult.country;

    const username: string = formData.get("username") as string;

    const password: string = formData.get("password") as string;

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

    try {
      Data.parse({
        platform: platform,
        ip: ip,
        username: username,
        password: password,
      });
    } catch (error) {
      logger.info(`${username} | failed_sign_in`);
      nextState = handleValidationError(error, nextState);
      return { ...nextState };
    }

    // Check if user exists
    const user = (
      await client.query(
        `SELECT id, email, password, status FROM users WHERE username = $1 OR email = $1`,
        [username],
      )
    ).rows[0];

    if (!user) {
      logger.info(`${username} | failed_sign_in`);
      nextState.username = "No user found";
      return { ...nextState };
    }

    if (user.status === "banned") {
      logger.info(`${username} | failed_sign_in`);
      nextState.message =
        "You were banned. Contact support@simpictures.com for more info";
      return { ...nextState };
    }

    const requireCaptcha = (
      await client.query(
        `
        SELECT CASE
            WHEN EXISTS (
                SELECT 1
                FROM (
                    SELECT successful
                    FROM login_attempts
                    WHERE user_id = $1
                    ORDER BY created_at DESC
                    LIMIT 3
                ) AS last_five_attempts
                WHERE successful <> false
            )
            THEN false
            ELSE true
        END AS result;
        `,
        [user.id],
      )
    ).rows[0]["result"];

    const captchaToken = formData.get("h-captcha-response") as string;

    if (
      requireCaptcha &&
      !(await verify(process.env.HCAPTCHA_SECRET ?? "", captchaToken)).success
    ) {
      logger.info(`${username} | failed_sign_in`);
      nextState.captcha = "Please complete the captcha";
      return { ...nextState };
    }

    const passwordMatches = bcrypt.compareSync(password, user.password);

    if (!passwordMatches) {
      await client.query(
        `INSERT INTO login_attempts (ip, location, platform, user_id, successful) VALUES ($1, $2, $3, $4, false)`,
        [ip, location, platform, user.id],
      );
      nextState.password = "Incorrect password";
      logger.info(`${username} | failed_sign_in`);
      if (requireCaptcha) nextState.captcha = "Please complete the captcha";
      return { ...nextState };
    }

    await client.query(
      `INSERT INTO login_attempts (ip, location, platform, user_id, successful) VALUES ($1, $2, $3, $4, true)`,
      [ip, location, platform, user.id],
    );

    await createNewSession(user.id, platform);

    logger.info(`${username} | sign_in`);

    nextState.message = "success";
    return { ...nextState };
  } catch (e) {
    nextState.message = "Failed to create: " + e;
    return { ...nextState };
  }
}
