// app/api/notifications/read/route.ts

import { NextResponse } from "next/server";
import { internal_checkAuth } from "@/lib/services/internalCheckAuth";
import pgConnect from "@/lib/db/pgConnect";

export async function POST(req: Request) {
  try {
    let id: number | null = null;

    // Try to parse JSON body if it exists
    try {
      const body = await req.json();
      id = body?.id ?? null;
    } catch {
      // No body → default to null (mark all notifications)
      id = null;
    }

    const client = await pgConnect();
    const user = await internal_checkAuth();

    if (!user || user.status === "unverified" || user.status === "banned") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await client.query(
      `UPDATE notifications 
       SET seen = NOW() 
       WHERE (id = $1 OR $1 IS NULL) AND user_id = $2`,
      [id, user.id],
    );

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error marking notifications as read:", err);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
