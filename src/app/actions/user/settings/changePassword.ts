"use server";

import { z } from "zod";
import bcrypt from "bcryptjs";
import pgConnect from "@/lib/db/pgConnect";
import setPassword from "@/lib/services/setPassword";
import handleValidationError from "@/lib/utils/handleValidationError";
import { internal_checkAuth } from "@/lib/services/internalCheckAuth";
import { createErrorResponse, createResponse } from "@/lib/utils/createResponse";

export type ChangePasswordPayload = {
  oldPassword: string;
  newPassword: string;
};

const allowedFields = [
  "oldPassword",
  "newPassword",
] as const;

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

    const passwordMatches = await bcrypt.compare(oldPassword, userPassword);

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
    const { root, fieldErrors } = handleValidationError(result.error, allowedFields);
    return createErrorResponse(root, fieldErrors);
  }

  try {
    await setPassword(user.id, newPassword);
  } catch (error) {
    console.log(error);
    return createErrorResponse("An unexpected error occurred during setting your new password");
  }

  return createResponse(undefined, "Password has been successfully changed");
}
