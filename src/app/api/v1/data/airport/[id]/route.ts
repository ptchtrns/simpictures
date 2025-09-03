import { internal_checkAuth } from "@/lib/internalCheckAuth";
import pgConnect from "@/lib/pgConnect";
import { NextRequest, NextResponse } from "next/server";

// eslint-disable-next-line no-unused-vars
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const airlineId = Number((await params).id); // Extract the `id` from the body

    // Validate the ID
    if (!airlineId || typeof airlineId !== "number") {
      return NextResponse.json(
        { error: "Invalid ID format. ID must be a number." },
        { status: 400 },
      );
    }

    const client = await pgConnect();
    const user = await internal_checkAuth();

    if (!user) {
      return NextResponse.json(
        { error: "Not authenticated." },
        { status: 403 },
      );
    }

    if (user.status === "banned" || user.status === "unverified") {
      return NextResponse.json({ error: "Unauthorized." }, { status: 403 });
    }

    const airport = (
      await client.query(
        `SELECT id, name, gps_code FROM airports WHERE id = $1`,
        [airlineId],
      )
    ).rows[0];

    return NextResponse.json(airport, { status: 200 });
  } catch (error: unknown) {
    console.error("Error fetching:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
