"use server";

import dbConnect from "@/lib/db/dbConnect";
import { v4 as uuidv4 } from "uuid";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createNewSession } from "../../../lib/services/createNewSession";
import { headers } from "next/headers";
import { sendConfirmEmailLink } from "@/lib/services/emailControl";
import pgConnect from "@/lib/db/pgConnect";
import resetFields from "@/lib/utils/resetFields";
import { verify } from "hcaptcha";
import logger from "@/lib/services/logger";
import setPassword from "@/lib/services/setPassword";
import { get } from "@vercel/edge-config";
import { internal_checkAuth } from "@/lib/services/internalCheckAuth";
import handleValidationError from "@/lib/utils/handleValidationError";
import discordLogger from "@/lib/services/discordLogger";

/**
 *
 * Register function, creates a user
 *
 * prevState needs to be used, so this function needs edited a bit as well as some others
 *
 * @param prevState
 * @param formData
 * @param request
 * @param response
 * @returns
 */

export async function signUp(
  prevState: {
    username: string;
    email: string;
    password: string;
    passwordConfirm: string;
    agree: string;
    captcha: string;
    result: string;
  },
  formData: FormData,
) {
  let nextState = resetFields(prevState);

  const sign_up_temporarily_disabled = (await get(
    "sign_up_temporarily_disabled",
  )) as boolean;
  if (sign_up_temporarily_disabled) {
    nextState.result =
      "Sign up is temporarilty disabled. Please try again a bit later.";
    return { ...nextState };
  }

  const client = await pgConnect();
  try {
    if (await internal_checkAuth()) {
      nextState.username = "You are already signed in";
      return { ...nextState };
    }
    await dbConnect();

    const { platform, username, email, password, passwordConfirm } =
      Object.fromEntries(formData.entries()) as unknown as {
        platform: string;
        username: string;
        email: string;
        password: string;
        passwordConfirm: string;
      };

    const agree = formData.get("agree") ? true : false;
    const newsletter = formData.get("newsletter") ? true : false;

    const headersList = await headers();

    const ip = headersList.get("x-forwarded-for") || "121.0.0.1";

    const lowerCaseEmail = email.toLowerCase();

    const captchaToken = formData.get("h-captcha-response") as string;

    if (
      !(await verify(process.env.HCAPTCHA_SECRET ?? "", captchaToken)).success
    ) {
      logger.info(`${username} | unsuccessful_user_create`);
      nextState.captcha = "Please complete the captcha";
      return { ...nextState };
    }

    const Data = z.object({
      platform: z.string().max(100),
      ip: z.string().max(100), // using .ip() will not work locally, and i dont think there is much point of actually checking the ip right now
      username: z
        .string()
        .min(3, {
          message: "Username should be at least three characters long",
        })
        .max(20, { message: "Username must be 20 or less characters long" })
        .refine((value) => /^[a-zA-Z0-9_]+$/.test(value), {
          message:
            "Username can only contain Latin letters (both big and small), numbers, and underscores (_)",
        }),
      email: z
        .email({ message: "Incorrect e-mail" })
        .max(75, { message: "E-mail must be 75 or less characters long" }),
      password: z
        .string()
        .min(8, { message: "Password should be at least 8 characters long" })
        .max(100, { message: "Password must be 100 or less characters long" }),
      agree: z.literal(true, {
        errorMap: () => ({ message: "You must check this checkbox" }),
      }),
    });

    try {
      Data.parse({
        platform: platform,
        ip: ip,
        username: username,
        email: lowerCaseEmail,
        password: password,
        agree: agree,
      });
    } catch (error) {
      logger.info(`${username} | unsuccessful_user_create`);
      nextState = handleValidationError(error, nextState);
      return { ...nextState };
    }

    const usernameBan = (
      await client.query(
        `SELECT EXISTS (SELECT 1 FROM blocklist WHERE type = 'username' AND LOWER(value) = LOWER($1)) AS exists`,
        [username],
      )
    ).rows[0]["exists"];

    if (usernameBan) {
      logger.info(`${username} | unsuccessful_user_create`);
      nextState.username = "Username is unavailable";
      return { ...nextState };
    }

    const emailBan = (
      await client.query(
        `SELECT EXISTS (SELECT 1 FROM blocklist WHERE type = 'email' AND LOWER(value) = LOWER($1)) AS exists`,
        [lowerCaseEmail],
      )
    ).rows[0]["exists"];

    if (emailBan) {
      logger.info(`${username} | unsuccessful_user_create`);
      nextState.email = "This e-mail is unavailable";
      return { ...nextState };
    }

    const userUsername = (
      await client.query(
        `SELECT EXISTS (SELECT 1 FROM users WHERE username = $1) AS exists`,
        [username],
      )
    ).rows[0]["exists"];
    const userEmail = (
      await client.query(
        `SELECT EXISTS (SELECT 1 FROM users WHERE email = $1) AS exists`,
        [lowerCaseEmail],
      )
    ).rows[0]["exists"];

    if (userUsername) {
      nextState.username = "A user with such username already exists";
    }

    if (userEmail) {
      nextState.username = "A user with such email already exists";
    }

    if (passwordConfirm !== password) {
      nextState.passwordConfirm = "Passwords do not match";
    }

    if (Object.values(nextState).some((error) => error !== "")) {
      logger.info(`${username} | unsuccessful_user_create`);
      return { ...nextState };
    }

    const emailKey = uuidv4();

    await sendConfirmEmailLink(lowerCaseEmail, username, emailKey);

    try {
      const newUser = (
        await client.query(
          `
          INSERT INTO users (
            username, email, password, email_verify_key, password_change_key,
            password_change_at, quick_bio, bio, newsletter, home_airport_id,
            pfp, pfp_preview_hash, banner, banner_preview_hash, status, agree
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16
          ) RETURNING id;
        `,
          [
            username,
            lowerCaseEmail,
            "",
            emailKey,
            null, // password_change_key
            null, // password_change_at
            "", // quick_bio
            "", // bio
            newsletter, // newsletter
            null, // home_airport_id
            null, // pfp
            null, // pfp_preview_hash
            "#ffffff", // banner
            null, // banner_preview_hash
            "unverified", // status
            agree, // agree
          ],
        )
      ).rows[0];

      await setPassword(newUser.id, password);

      await createNewSession(newUser.id, platform);

      logger.info(`${username} | user_created`);

      await discordLogger(
        "New user signed up",
        `[${username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${username})`,
      );
    } catch (error) {
      logger.info(`${username} | unsuccessful_user_create`);
      console.log(error);
      nextState.result = "Error creating a user account";
      return { ...nextState };
    }
  } catch (e) {
    console.log(e);
    nextState.result = "Failed to create: " + e;
    return { ...nextState };
  }

  redirect("/auth/set-up");
}
