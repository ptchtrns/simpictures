"use server";

import { redirect } from "next/navigation";
import pgConnect from "@/lib/db/pgConnect";
import { getSessionUser } from "@/lib/services/auth/getSessionUser";
import { createErrorResponse } from "@/lib/utils/createResponse";
import { signOut } from "./signOut";

export async function signOutAll() {
  const client = await pgConnect();
  try {
    const user = await getSessionUser();

    if(!user) {
      return createErrorResponse("Unauthorized.");
    }

    await client.query("DELETE FROM sessions WHERE user_id = $1", [
      user.id,
    ]);

    await signOut();

    /* logger.info(`${user?.username && "unknown"} | sign_out_all`); */
  } catch (e) {
    return { message: "Failed to log out: " + e };
  }
  redirect("/auth/");
}
