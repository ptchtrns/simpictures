import { NextResponse } from "next/server";

import pgConnect from "@/lib/db/pgConnect";
import { getSessionUser } from "@/lib/services/auth/getSessionUser";
import { sessionUserIsModerator } from "@/lib/services/auth/authPredicates";

export async function GET() {
  try {
    const client = await pgConnect();
    const user = await getSessionUser();
    if (!sessionUserIsModerator(user))
      return NextResponse.json(
        { error: "Error fetching moderators" },
        { status: 401 },
      );
    const res = (
      await client.query(
        `SELECT
        moderator.id,
        moderator.username,
        moderator.pfp,
        moderator.pfp_preview_hash
        FROM users AS moderator
        WHERE status = 'moderator'`,
        [],
      )
    ).rows;
    return NextResponse.json(res);
  } catch (error) {
    console.error("Error fetching moderators:", error);
    return NextResponse.json(
      { error: "Error fetching moderators" },
      { status: 500 },
    );
  }
}
