import { getSessionUser } from "@/lib/services/auth/getSessionUser";
import pgConnect from "@/lib/db/pgConnect";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  try {
    const client = await pgConnect();
    const user = await getSessionUser();
    if (!user)
      return NextResponse.json(
        { error: "Unauthorized." },
        { status: 401 },
      );
    
    const result = (
      await client.query(
        `SELECT
        public_uuid,
        ip,
        platform,
        location,
        (public_uuid = $2) AS is_current
        FROM sessions WHERE user_id = $1`,
        [user.id, user.public_session_uuid],
      )
    ).rows;
    return NextResponse.json(result);
  } catch (error) {
    console.error("Error fetching sessions:", error);
    return NextResponse.json(
      { error: "Error fetching sessions" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const client = await pgConnect();
    const user = await getSessionUser();
    if (!user)
      return NextResponse.json(
        { error: "Unauthorized." },
        { status: 401 },
      );
    
      
    const { public_uuid } = await request.json();
    if (user.public_session_uuid === public_uuid)
      return NextResponse.json(
        { error: "Cannot log out the current session." },
        { status: 403 },
      );

    await client.query(
      "DELETE FROM sessions WHERE public_uuid = $1 AND user_id = $2",
      [public_uuid, user.id],
    );

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Error deleting session:", error);
    return NextResponse.json(
      { error: "Error deleting session" },
      { status: 500 },
    );
  }
}
