"use server";

import { cookies } from "next/headers";
import dbConnect from "@/lib/dbConnect";
import * as jose from "jose";
import { checkSessionValidities } from "../../../lib/checkSessionValidities";
import pgConnect from "@/lib/pgConnect";

export interface AuthCheck  {
  id: number;
  username: string;
  email: string;
  created_at: Date;
  pfp: string;
  pfp_preview_hash: string;
  status: "unverified" | "banned" | "normal" | "moderator";
}

interface DecodedJWT {
  payload: {
    uuid: string;
    user_id: number;
    exp: number;
    iat: number;
  };
}

// Function to filter object properties
function filterAuthCheck(obj: any): AuthCheck {
  return {
    id: obj.id,
    username: obj.username,
    email: obj.email,
    created_at: obj.created_at,
    pfp: obj.pfp,
    pfp_preview_hash: obj.pfp_preview_hash,
    status: obj.status
  };
}

/**
 *
 * Function, which checks whether a user is authorised or not
 *
 * @returns null or user object
 */

export async function checkAuth(): Promise<AuthCheck | null> { // server actions cant return string, return should be chaged
    try {
      await dbConnect();
      const client = await pgConnect()
      let user;
      const cookieStore = cookies();
      const userSessionCookie = cookieStore.get("jwt");
  
      // if there is no session cookie and the page requires authorizaion, redirect to denied
      if (!userSessionCookie) return null;
  
      const jwtSecretKey = process.env.JWT_SECRET;
      try {
        const decoded: DecodedJWT = await jose.jwtVerify(
          userSessionCookie.value,
          new TextEncoder().encode(jwtSecretKey)
        ); // check if jwt in it is correct
        await checkSessionValidities(decoded.payload.user_id)
        user = (await client.query("SELECT id, username, email, created_at, pfp, pfp_preview_hash, banner, banner_preview_hash, status FROM users WHERE id = $1", [decoded.payload.user_id,])).rows[0]
        const activeSession = (await client.query("SELECT * FROM sessions WHERE uuid = $1", [decoded.payload.uuid,])).rows[0]
        if (!activeSession) {
          cookies().delete("jwt");
          return null;
        }


      } catch (error) {
        console.log("JWT error: "+error)
        cookies().delete("jwt");
        return null;
      }

      // remove 'sessions' property from user object
      // const { sessions, ...userWithoutSessions } = user.toObject();

      return JSON.parse(JSON.stringify(filterAuthCheck(user))) as AuthCheck;
      // even though it works, this construction is weird and it needs to be changed
      // this works only because of the way this is written
    } catch (e) {
      console.log("Failed to check auth: " + e)
      return null;
    }
  }
  