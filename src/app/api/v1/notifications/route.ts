import { NextResponse } from "next/server";

import pgConnect from "@/lib/db/pgConnect";
import { internal_checkAuth } from "@/lib/services/internalCheckAuth";

export async function GET() {
  try {
    const client = await pgConnect();
    const user = await internal_checkAuth();
    if (!user)
      return NextResponse.json(
        { error: "Error fetching notifications" },
        { status: 401 },
      );
    const res = (
      await client.query(
        `SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC`,
        [user.id],
      )
    ).rows;
    return NextResponse.json(res);
  } catch (error) {
    console.error("Error fetching notifications:", error);
    return NextResponse.json(
      { error: "Error fetching notifications" },
      { status: 500 },
    );
  }
}
