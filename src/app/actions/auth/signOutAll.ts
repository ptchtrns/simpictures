"use server";

import { cookies } from "next/headers";
import * as jose from "jose";
import { redirect } from "next/navigation";
import { checkAuth } from "./checkAuth"
import pgConnect from "@/lib/pgConnect";
import logger from "@/lib/logger";



export async function signOutAll() {
  const client = await pgConnect()
  try {
    const user = await checkAuth();

    const cookieStore = cookies();

    const userSessionCookie: any = cookieStore.get("jwt");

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
      new TextEncoder().encode(jwtSecretKey)
    ); // check if jwt in it is correct

    await client.query("DELETE FROM sessions WHERE user_id = $1", [decoded.payload.user_id])

    cookies().delete("jwt");

    logger.info(`${user?.username && "unknown"} | sign_out_all`)
  } catch (e) {
    return { message: "Failed to log out: " + e };
  }
  redirect("/auth/");
}

