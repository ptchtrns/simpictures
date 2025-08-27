import { internal_checkAuth } from "@/lib/internalCheckAuth";
import pgConnect from "@/lib/pgConnect";
import { NextRequest, NextResponse } from "next/server";

// eslint-disable-next-line no-unused-vars
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const q = searchParams.get("q") ?? "";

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

    const flightsims = (
        await client.query(
        `SELECT
        fs.id, fs.name, COUNT(p.id) AS picture_count
        FROM flightsims fs
        LEFT JOIN pictures p ON fs.id = p.flightsim_id
        WHERE name ILIKE '%' || $1 || '%' OR short_name ILIKE '%' || $1 || '%'
        GROUP BY fs.id, fs.name
        ORDER BY picture_count DESC
        LIMIT 15`,
        [q],
        )
    ).rows;
    
    return NextResponse.json(flightsims, { status: 200 });
  } catch (error: unknown) {
    console.error("Error fetching:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
