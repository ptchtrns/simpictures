"use server";

import { isValidObjectId } from "mongoose";
import pgConnect from "@/lib/pgConnect";
import { internal_checkAuth } from "@/lib/internalCheckAuth";

export default async function deleteSession(sessionId: string) {
  const client = await pgConnect();
  try {
    const user = await internal_checkAuth();
    if (!user) {
      return;
    }
    if (!isValidObjectId(sessionId)) {
      return;
    }
    await client.query("DELETE FROM sessions WHERE id = $1", [sessionId]);
    return true;
  } catch (error) {
    console.log("Deleting sesion error: ", error);
    return;
  }
}
