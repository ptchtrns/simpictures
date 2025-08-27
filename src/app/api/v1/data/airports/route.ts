import { internal_checkAuth } from "@/lib/internalCheckAuth";
import pgConnect from "@/lib/pgConnect";
import { NextRequest, NextResponse } from "next/server";

// eslint-disable-next-line no-unused-vars
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const q = searchParams.get("q") ?? "";

     if (!q) return NextResponse.json([], { status: 200 });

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

    const airports = (
      await client.query(
        `
      SELECT id, name, gps_code
      FROM airports
      WHERE (name ILIKE '%' || $1 || '%' OR gps_code = UPPER($1)) AND length(gps_code) = 4
      ORDER BY
        CASE 
          WHEN $1 <> '' THEN CASE 
            WHEN gps_code = UPPER($1) THEN 1 
            ELSE 2 
            END
          ELSE NULL
        END, 
        name
      LIMIT 15
      `,
        [q],
      )
    ).rows;
    
    return NextResponse.json(airports, { status: 200 });
  } catch (error: unknown) {
    console.error("Error fetching:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
