"server-only";

import { cookies } from "next/headers";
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

// Function, which checks whether a user is authorised or not
export async function internal_checkAuth(): Promise<CheckAuth | null> {
  // server actions cant return string, return should be chaged
  try {
    const client = await pgConnect();
    const cookieStore = await cookies();
    const userSessionCookie = cookieStore.get("session")?.value;

    // if there is no session cookie and the page requires authorizaion, redirect to denied
    if (!userSessionCookie) return null;

    let activeSession;

    try {
      activeSession = (
        await client.query(
          `
          SELECT 
            users.id,
            users.username,
            users.quick_bio,
            users.email,
            users.created_at,
            users.pfp,
            users.pfp_preview_hash,
            users.banner,
            users.banner_preview_hash,
            users.status,
            users.changelog_viewed
          FROM sessions
          JOIN users ON users.id = sessions.user_id
          WHERE sessions.uuid = $1
          `,
          [userSessionCookie]
        )
      ).rows[0];
      if (!activeSession) {
        cookieStore.delete("session");
        return null;
      }
    } catch (error) {
      console.log("Check auth " + error);
      cookieStore.delete("session");
      return null;
    }

    return filterAuthCheck(activeSession);
  } catch (e) {
    console.log("Failed to check auth: " + e);
    return null;
  }
}
