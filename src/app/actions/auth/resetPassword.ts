"use server";

import { z } from "zod";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import pgConnect from "@/lib/db/pgConnect";
import setPassword from "@/lib/services/setPassword";
import resetFields from "@/lib/utils/resetFields";
import handleValidationError from "@/lib/utils/handleValidationError";

export default async function resetPassword(
  prevState: {
    newPassword: string;
    repeatNewPassword: string;
    result: string;
  },
  formData: FormData,
) {
  let nextState = resetFields(prevState);

  const key: string = formData.get("resetKey") as string;
  const email: string = formData.get("email") as string;
  const newPassword: string = formData.get("newPassword") as string;
  const repeatNewPassword: string = formData.get("repeatNewPassword") as string;

  const client = await pgConnect();

  const user = (
    await client.query(
      `SELECT id, password_change_at, password, username FROM users WHERE email = $1 AND password_change_key = $2`,
      [email, key],
    )
  ).rows[0];

  const Data = z
    .object({
      newPassword: z
        .string()
        .min(8, { message: "Password should be at least 8 characters long" })
        .max(100, { message: "Password must be 100 or less characters long" }),
      repeatNewPassword: z
        .string()
        .max(100, { message: "Password must be 100 or less characters long" }),
      key: z.string().max(100, { message: "Incorrect data" }),
      email: z
        .string()
        .max(75, { message: "Incorrect data" })
        .email({ message: "Incorrect data" }),
    })
    .refine((data) => data.newPassword === data.repeatNewPassword, {
      message: "Passwords do not match",
      path: ["repeatNewPassword"],
    });

  try {
    if (!user) {
      nextState.result = "E-mail and key incorrect";
      return { ...nextState };
    }

    if (
      user.password_change_at &&
      Date.now() - new Date(user.password_change_at).getTime() >
        2 * 60 * 60 * 1000
    ) {
      // no more than two hours
      nextState.result =
        "Key is too old. Please request password reset one more time.";
      return { ...nextState };
    }
  } catch (error) {
    console.log("Error comparing data from database: ", error);
    nextState.result = "Error comparing data from database";
    return { ...nextState };
  }

  try {
    Data.parse({
      newPassword: newPassword,
      repeatNewPassword: repeatNewPassword,
      key: key,
      email: email,
    });
  } catch (error) {
    nextState = handleValidationError(error, nextState);
    return { ...nextState };
  }

  try {
    const passwordMatches = bcrypt.compareSync(newPassword, user.password);

    if (passwordMatches) {
      nextState.newPassword =
        "New password should not be the same as the old one.";
      return { ...nextState };
    }
  } catch (error) {
    console.log("Error comparing data from database, 2: ", error);
    nextState.result = "Error comparing data from database";
    return { ...nextState };
  }

  try {
    await setPassword(user.id, newPassword);
  } catch (error) {
    nextState.result =
      "An unexpected error occurred during setting your new password.";
    console.log(
      "An unexpected error occurred during setting a new password: ",
      error,
    );
    return { ...nextState };
  }

  redirect("/auth/set-new-password/success");
}
