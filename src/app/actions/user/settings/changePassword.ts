"use server";

import { z } from "zod";
import bcrypt from "bcryptjs";
import pgConnect from "@/lib/pgConnect";
import setPassword from "@/lib/setPassword";
import handleValidationError from "@/lib/handleValidationError";
import { internal_checkAuth } from "@/lib/internalCheckAuth";
import resetFields from "@/lib/resetFields";

export type ChangePasswordState = {
  oldPassword: string;
  newPassword: string;
  repeatNewPassword: string;
  error: string;
  message: string;
};

export default async function changePassword(
  prevState: ChangePasswordState,
  formData: FormData,
) {
  let newState = resetFields(prevState);

  const oldPassword: string = formData.get("oldPassword") as string;
  const newPassword: string = formData.get("newPassword") as string;
  const repeatNewPassword: string = formData.get("repeatNewPassword") as string;

  const user = await internal_checkAuth();

  const client = await pgConnect();

  if (!user) {
    newState.error = "You are not authorized to perform this action.";
    return { ...newState };
  }

  const Data = z
    .object({
      oldPassword: z
        .string()
        .max(100, { message: "Password must be 100 or less characters long" }),
      newPassword: z
        .string()
        .min(8, { message: "Password should be at least 8 characters long" })
        .max(100, { message: "Password must be 100 or less characters long" }),
      repeatNewPassword: z
        .string()
        .max(100, { message: "Password must be 100 or less characters long" }),
    })
    .refine((data) => data.newPassword === data.repeatNewPassword, {
      message: "Passwords do not match",
      path: ["repeatNewPassword"],
    })
    .refine((data) => data.newPassword !== data.oldPassword, {
      message: "New password must not match the old password",
      path: ["newPassword"],
    });

  try {
    const userPassword = (
      await client.query(`SELECT password FROM users WHERE id = $1`, [user.id])
    ).rows[0]["password"];

    const passwordMatches = bcrypt.compareSync(oldPassword, userPassword);

    if (!passwordMatches) {
      newState.oldPassword = "Incorrect password";
      return { ...newState };
    }
  } catch (error) {
    console.log("Error comparing passwords: ", error);
    newState.error = "Error comparing passwords";
    return { ...newState };
  }

  try {
    Data.parse({
      oldPassword: oldPassword,
      newPassword: newPassword,
      repeatNewPassword: repeatNewPassword,
    });
  } catch (error) {
    newState = handleValidationError(error, newState);
    return { ...newState };
  }

  try {
    await setPassword(user.id, newPassword);
  } catch (error) {
    newState.error =
      "An unexpected error occurred during setting your new password.";
    console.log(
      "An unexpected error occurred during setting a new password: ",
      error,
    );
    return { ...newState };
  }

  newState.message = "Password has been successfully changed";
  return { ...newState };
}
