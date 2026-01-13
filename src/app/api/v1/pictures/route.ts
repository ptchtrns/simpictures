import { NextRequest, NextResponse } from "next/server";
import pgConnect from "@/lib/db/pgConnect";
import { internal_checkAuth } from "@/lib/services/internalCheckAuth";
import { createErrorResponse, createResponse } from "@/lib/utils/createResponse";

export type PictureStatus = "published"
        | "highlighted"
        | "all"
        | "unscreened";

export type PicturesFilter = {
  user_id?: number;
  status?: PictureStatus
};

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    // Allowed sort parameters and their corresponding DB columns
    const allowedSorts = {
      created_at: "picture.created_at",
    } as const;
    type SortBy = keyof typeof allowedSorts; // "created_at" | "id"

    // Read query parameters
    const sortByRaw = searchParams.get("sort_by");
    const inverted = searchParams.get("inverted") === "true";
    const rawCursor = searchParams.get("cursor");

    // Validate sortBy
    if (!sortByRaw || !(sortByRaw in allowedSorts)) {
      return NextResponse.json(
        { error: `Invalid sort_by. Allowed values: ${Object.keys(allowedSorts).join(", ")}` },
        { status: 400 }
      );
    }
    const sortBy: SortBy = sortByRaw as SortBy;
    const sortColumn = allowedSorts[sortBy]; // "picture.created_at" or "picture.id"

    // Parse cursor according to sortBy
    let cursor: number | null = null;

    if (rawCursor) {
      const parsed = parseInt(rawCursor, 10);
      if (isNaN(parsed)) {
        return NextResponse.json(createErrorResponse("Invalid cursor"), { status: 400 });
      }
      cursor = parsed;
    }

    const filter: PicturesFilter = {
      user_id: searchParams.has("user_id")
        ? parseInt(searchParams.get("user_id") as string, 10)
        : undefined,
      status: (searchParams.get("status") as
        PictureStatus) || "published",
    };

    const client = await pgConnect();
    const user = await internal_checkAuth();

    const conditions: string[] = [];
    const values: (string | number)[] = [];

    if (cursor !== null) {
      const operator = inverted ? ">" : "<"; // ASC = inverted = next, DESC = normal
      conditions.push(`picture.id ${operator} $${values.length + 1}`);
      values.push(cursor);
    }
    if (filter.user_id) {
      conditions.push(`picture.user_id = $${values.length + 1}`);
      values.push(filter.user_id);
    }

    switch (filter.status) {
      case "published":
      case "highlighted":
        conditions.push("picture.is_published = true");
        break;
      case "unscreened":
        if (user && (filter.user_id == user.id || user.status == "moderator")) {
          conditions.push("picture.is_published = false");
          conditions.push("picture.moderation_status IS NULL");
        }
        break;
      case "all":
        if (user && (filter.user_id == user.id || user.status == "moderator")) {
          // No additional conditions needed for 'all' with user privileges
        } else {
          conditions.push("picture.is_published = true");
        }
        break;
    }

    let query = `SELECT
        picture.id,
        picture.user_id,
        picture.is_published,
        picture.image,
        picture.aspect_ratio,
        picture.preview_hash,
        u.username,
        u.pfp_preview_hash,
        u.pfp,
        picture.created_at,
        picture.aircraft_registration,
        aircraft.code AS aircraft_code, 
        picture.location_prefix,
        location.gps_code AS location_airport_icao, 
        picture.location_string,
        picture.preview_uuid,
        EXISTS (
          SELECT 1
          FROM highlighted_pictures
          WHERE highlighted_pictures.picture_id = picture.id
        ) AS is_highlighted,
        picture.moderation_status
      ${
        filter.status === "highlighted"
          ? `
          FROM highlighted_pictures AS hp
          JOIN pictures AS picture ON hp.picture_id = picture.id
        `
          : `
          FROM pictures AS picture
        `
      }
      LEFT JOIN users AS u ON picture.user_id = u.id
      LEFT JOIN aircraft ON picture.aircraft_id = aircraft.id
      LEFT JOIN airports AS location ON picture.location_airport_id = location.id`;
    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(" AND ")}`;
    }

    query += ` ORDER BY ${sortColumn} ${inverted ? "ASC" : "DESC"}, picture.id ${inverted ? "ASC" : "DESC"} LIMIT 19`;

    const { rows } = await client.query(query, values);
    const hasMore = rows.length > 18;
    if (hasMore) {
      rows.pop(); // remove the extra row
    }
    const lastRow = rows[rows.length - 1];
    const nextCursor = lastRow ? lastRow.id as number : undefined;
    return NextResponse.json(createResponse(rows, undefined, nextCursor, hasMore));
  } catch (error) {
    console.error("Error fetching pictures:", error);
    return NextResponse.json(
      createErrorResponse("Unexpected error"),
      { status: 500 }
    );
  }
}
