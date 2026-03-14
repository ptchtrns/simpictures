"use server";

import { cookies } from "next/headers";
import pgConnect from "@/lib/db/pgConnect";
import { createErrorResponse } from "@/lib/utils/createResponse";
import { getSessionUser } from "@/lib/services/auth/getSessionUser";

export async function signOut() {
  const client = await pgConnect();
  try {
    const user = await getSessionUser();

    if(!user) {
      return createErrorResponse("Unauthorized.");
    }

    const cookieStore = await cookies();

    const userSessionCookie = cookieStore.get("session")?.value;

    if (!userSessionCookie) {
      // if there is no session cookie and the page requires authorizaion, redirect to denied
      return { message: "Failed to log out" };
    }

    await client.query("DELETE FROM sessions WHERE uuid = $1", [
      userSessionCookie,
    ]);

    cookieStore.delete("session");

    /* logger.info(`${user?.username && "unknown"} | sign_out`); */
  } catch (e) {
    return { message: "Failed to log out: " + e };
  }
}
