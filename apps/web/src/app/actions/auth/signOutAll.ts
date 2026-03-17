"use server";

import { redirect } from "next/navigation";
import pgConnect from "@/lib/db/pgConnect";
import { getSessionUser } from "@/lib/services/auth/getSessionUser";
import { createErrorResponse } from "@/lib/utils/createResponse";
import { signOut } from "./signOut";
import { addEvent } from "@/lib/services/securityEvents";
import { headers } from "next/headers";
import { requestInfo } from "@/lib/services/requestInfo";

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

    const { ip, location } = requestInfo(await headers());

    await addEvent({
      type: "sign_out_all",
      successful: true,
      ip,
      location,
      userId: user.id,
      identifier: user.username,
      resultCode: "signed_out",
    });
  } catch (e) {
    return { message: "Failed to log out: " + e };
  }
  redirect("/auth/");
}
