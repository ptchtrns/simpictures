"server-only";

import { cookies } from "next/headers";
import dbConnect from "@/lib/db/dbConnect";
import * as jose from "jose";
import { checkSessionValidities } from "./checkSessionValidities";
import pgConnect from "@/lib/db/pgConnect";
import CheckAuth from "../../types/CheckAuth";

// Function to filter object properties
function filterAuthCheck<T extends CheckAuth>(obj: T): CheckAuth {
  return {
    id: obj.id,
    username: obj.username,
    quick_bio: obj.quick_bio,
    email: obj.email,
    created_at: obj.created_at,
    pfp: obj.pfp,
    pfp_preview_hash: obj.pfp_preview_hash,
    banner: obj.banner,
    banner_preview_hash: obj.banner_preview_hash,
    status: obj.status,
    changelog_viewed: obj.changelog_viewed,
  };
}

/**
 *
 * Function, which checks whether a user is authorised or not
 *
 * @returns null or user object
 */

export async function internal_checkAuth(): Promise<CheckAuth | null> {
  // server actions cant return string, return should be chaged
  try {
    await dbConnect();
    const client = await pgConnect();
    let user;
    const cookieStore = await cookies();
    const userSessionCookie = cookieStore.get("jwt");

    // if there is no session cookie and the page requires authorizaion, redirect to denied
    if (!userSessionCookie) return null;

    const jwtSecretKey = process.env.JWT_SECRET;

    try {
      const decoded: {
        payload: {
          uuid: string;
          user_id: number;
          exp: number;
          iat: number;
        };
      } = await jose.jwtVerify(
        userSessionCookie.value,
        new TextEncoder().encode(jwtSecretKey),
      ); // check if jwt in it is correct
      await checkSessionValidities(decoded.payload.user_id);
      user = (
        await client.query(
          "SELECT id, username, quick_bio, email, created_at, pfp, pfp_preview_hash, banner, banner_preview_hash, status, changelog_viewed FROM users WHERE id = $1",
          [decoded.payload.user_id],
        )
      ).rows[0];
      const activeSession = (
        await client.query("SELECT * FROM sessions WHERE uuid = $1", [
          decoded.payload.uuid,
        ])
      ).rows[0];
      if (!activeSession) {
        cookieStore.delete("jwt");
        return null;
      }
    } catch (error) {
      console.log("JWT error: " + error);
      cookieStore.delete("jwt");
      return null;
    }

    return filterAuthCheck(user);
  } catch (e) {
    console.log("Failed to check auth: " + e);
    return null;
  }
}
