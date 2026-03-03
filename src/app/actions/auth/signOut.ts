"use server";

import { cookies } from "next/headers";
import pgConnect from "@/lib/db/pgConnect";
import { internal_checkAuth } from "@/lib/services/internalCheckAuth";

export async function signOut() {
  const client = await pgConnect();
  try {
    const user = await internal_checkAuth();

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
