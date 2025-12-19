"use server";

import { z } from "zod";
import bcrypt from "bcryptjs";
import pgConnect from "@/lib/pgConnect";
import setPassword from "@/lib/setPassword";
import handleValidationError from "@/lib/handleValidationError";
import { internal_checkAuth } from "@/lib/internalCheckAuth";
import { createErrorResponse, createResponse } from "@/lib/createResponse";

export type ChangePasswordPayload = {
  oldPassword: string;
  newPassword: string;
}

export type ChangePasswordFormInputs = {
  oldPassword: string;
  newPassword: string;
  repeatNewPassword: string;
}

export default async function changePassword(
  payload: ChangePasswordPayload,
) {
  const { oldPassword, newPassword } = payload;

  const user = await internal_checkAuth();

  const client = await pgConnect();

  if (!user) {
    return createErrorResponse("You are not authorized to perform this action.");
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
    });

  try {
    const userPassword = (
      await client.query(`SELECT password FROM users WHERE id = $1`, [user.id])
    ).rows[0]["password"];

    const passwordMatches = bcrypt.compareSync(oldPassword, userPassword);

    if (!passwordMatches) {
      return createErrorResponse(undefined, { oldPassword: "Incorrect password" });
    }
  } catch (error) {
    console.log(error);
    return createErrorResponse("Error comparing passwords");
  }

  const result = Data.safeParse({
    oldPassword,
    newPassword,
  });

  if (!result.success) {
    return createErrorResponse(undefined, handleValidationError(result.error, {} as ChangePasswordFormInputs));
  }

  try {
    await setPassword(user.id, newPassword);
  } catch (error) {
    console.log(error);
    return createErrorResponse("An unexpected error occurred during setting your new password");
  }

  return createResponse(undefined, "Password has been successfully changed");
}
