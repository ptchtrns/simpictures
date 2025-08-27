import { internal_checkAuth } from "@/lib/internalCheckAuth";
import pgConnect from "@/lib/pgConnect";
import { NextRequest, NextResponse } from "next/server";

// eslint-disable-next-line no-unused-vars
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const q = searchParams.get("q") ?? "";
    const flightsimId = Number(searchParams.get("flightsim_id"));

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

    const aircraft = (
        await client.query(
        `
        SELECT a.id, a.name
        FROM aircraft a
        JOIN aircraft_flightsims_relations afr ON a.id = afr.aircraft_id
        WHERE (name ILIKE '%' || $1 || '%' OR code ILIKE '%' || $1 || '%') AND afr.flightsim_id = $2
        LIMIT 15
        `,
        [q, flightsimId],
        )
    ).rows;
    
    return NextResponse.json(aircraft, { status: 200 });
  } catch (error: unknown) {
    console.error("Error fetching:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
