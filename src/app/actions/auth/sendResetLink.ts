"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { v4 as uuidv4 } from "uuid";
import { sendResetLinkEmail } from "@/lib/services/emailControl";
import pgConnect from "@/lib/db/pgConnect";
import resetFields from "@/lib/utils/resetFields";
import { verify } from "hcaptcha";
import logger from "@/lib/services/logger";
import handleValidationError from "@/lib/utils/handleValidationError";

export default async function sendResetLink(
  prevState: {
    email: string;
    captcha: string;
    result: string;
  },
  formData: FormData,
) {
  const client = await pgConnect();
  let nextState = resetFields(prevState);
  try {
    const captchaToken = formData.get("h-captcha-response") as string;

    if (
      !(await verify(process.env.HCAPTCHA_SECRET ?? "", captchaToken)).success
    ) {
      nextState.captcha = "Please complete the captcha";
      return { ...nextState };
    }

    const email: string = formData.get("email") as string;

    const Data = z.object({
      email: z
        .string()
        .max(75, { message: "E-mail must be 75 or less characters long" })
        .email({ message: "Incorrect e-mail" }),
    });

    try {
      Data.parse({
        email: email,
      });
    } catch (error) {
      nextState = handleValidationError(error, nextState);
      return { ...nextState };
    }

    const user = (
      await client.query(
        `SELECT id, username, password_change_at, status FROM users WHERE email = $1`,
        [email],
      )
    ).rows[0];

    if (!user) {
      nextState.email = "No user with such e-mail found";
      return { ...nextState };
    }

    if (
      (user.password_change_at &&
        Date.now() - new Date(user.password_change_at).getTime() <
          2 * 60 * 60 * 1000) ||
      user.status === "banned"
    ) {
      nextState.email = "Please try again later";
      return { ...nextState };
    }

    const resetKey = uuidv4();

    await sendResetLinkEmail(email, user.username, resetKey);

    try {
      await client.query(
        `UPDATE users SET password_change_key = $1, password_change_at = NOW() WHERE id = $2`,
        [resetKey, user.id],
      );
    } catch (error) {
      nextState.result = "Error setting a new password reset key";
      console.log("Error setting a new password reset key: ", error);
      return { ...nextState };
    }

    logger.info(`${user.username} | reset_link_sent`);
  } catch (error) {
    console.log("Unexpected error happened: ", error);
  }

  redirect("/auth/password-reset/success");
}
