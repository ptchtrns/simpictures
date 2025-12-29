"use server";

import { cookies } from "next/headers";
import * as jose from "jose";
import { redirect } from "next/navigation";
import pgConnect from "@/lib/db/pgConnect";
import logger from "@/lib/services/logger";
import { internal_checkAuth } from "@/lib/services/internalCheckAuth";

export async function signOutAll() {
  const client = await pgConnect();
  try {
    const user = await internal_checkAuth();

    const cookieStore = await cookies();

    const userSessionCookie = cookieStore.get("jwt");

    if (!userSessionCookie) {
      // if there is no session cookie and the page requires authorizaion, redirect to denied
      return { message: "Failed to log out" };
    }

    const jwtSecretKey = process.env.JWT_SECRET;

    interface DecodedJWT {
      payload: {
        uuid: string;
        user_id: string;
        exp: number;
        iat: number;
      };
    }

    const decoded: DecodedJWT = await jose.jwtVerify(
      userSessionCookie.value,
      new TextEncoder().encode(jwtSecretKey),
    ); // check if jwt in it is correct

    await client.query("DELETE FROM sessions WHERE user_id = $1", [
      decoded.payload.user_id,
    ]);

    cookieStore.delete("jwt");

    logger.info(`${user?.username && "unknown"} | sign_out_all`);
  } catch (e) {
    return { message: "Failed to log out: " + e };
  }
  redirect("/auth/");
}
