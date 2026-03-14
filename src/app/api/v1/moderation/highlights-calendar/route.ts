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
        { error: "Error fetching" },
        { status: 401 },
      );
    const res = (
      await client.query(
        `SELECT
        week.id,
        week.week_number,
        week.year,
        moderator.id AS moderator_id,
        moderator.username,
        moderator.pfp,
        moderator.pfp_preview_hash
        FROM highlight_week_assignments AS week
        LEFT JOIN users AS moderator ON user_id = moderator.id`,
        [],
      )
    ).rows;
    return NextResponse.json(res);
  } catch (error) {
    console.error("Error fetching:", error);
    return NextResponse.json(
      { error: "Error fetching" },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
    try {
        const client = await pgConnect();
        const user = await getSessionUser();

        if (!sessionUserIsModerator(user)) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const { week_year, week_number, user_id } = body;

        if (!week_year || !week_number || !user_id) {
            return NextResponse.json(
                { error: "week_year, week_number, and user_id are required" },
                { status: 400 }
            );
        }

        // Try updating first
        let res = await client.query(
            `UPDATE highlight_week_assignments
            SET user_id = $1
            WHERE year = $2 AND week_number = $3
            RETURNING id, week_number, year, user_id`,
            [user_id, week_year, week_number]
        );

        // If no existing week, create it
        if (res.rows.length === 0) {
        res = await client.query(
            `INSERT INTO highlight_week_assignments (year, week_number, user_id)
            VALUES ($1, $2, $3)
            RETURNING id, week_number, year, user_id`,
            [week_year, week_number, user_id]
            );
        }

        return NextResponse.json({ status: 200 });
    } catch (error) {
        console.error("Error assigning week:", error);
        return NextResponse.json({ error: "Error assigning week" }, { status: 500 });
    }
}

export async function DELETE(req: Request) {
    try {
        const client = await pgConnect();
        const user = await getSessionUser();

        if (!sessionUserIsModerator(user)) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const { week_year, week_number } = body;

        if (!week_year || !week_number) {
            return NextResponse.json(
                { error: "week_year and week_number are required" },
                { status: 400 }
            );
        }

        // Option 1: Delete the row entirely
        const res = await client.query(
            `DELETE FROM highlight_week_assignments
            WHERE year = $1 AND week_number = $2
            RETURNING id`,
            [week_year, week_number]
        );

        if (res.rows.length === 0) {
            return NextResponse.json({ error: "Week not found" }, { status: 404 });
        }

        return NextResponse.json({ status: 200 });
    } catch (error) {
        console.error("Error deleting week:", error);
        return NextResponse.json({ error: "Error deleting week" }, { status: 500 });
    }
}
