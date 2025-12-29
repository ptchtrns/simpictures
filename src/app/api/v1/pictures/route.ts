import { NextRequest, NextResponse } from "next/server";
import pgConnect from "@/lib/db/pgConnect";
import { internal_checkAuth } from "@/lib/services/internalCheckAuth";

type PicturesFilter = {
  id?: number;
  user_id?: number;
  highlighed?: boolean;
};

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const skip = parseInt(searchParams.get("skip") || "0", 10);
    const limit = parseInt(searchParams.get("limit") || "10", 10);
    const filter: PicturesFilter = {
      id: searchParams.has("id")
        ? parseInt(searchParams.get("id") as string, 10)
        : undefined,
      user_id: searchParams.has("user_id")
        ? parseInt(searchParams.get("user_id") as string, 10)
        : undefined,
      highlighed: searchParams.get("highlighted") === "true",
    };
    let isPublished =
      (searchParams.get("isPublished") as
        | "published"
        | "unpublished"
        | "unpublishedWithoutRejected"
        | "all") || "published";

    const previewId = searchParams.get("preview_id") as string | null;
    const inverted = searchParams.get("inverted") === "true";

    const client = await pgConnect();
    const user = await internal_checkAuth();

    const conditions: string[] = [];
    const values: (string | number)[] = [];

    if (filter.user_id) {
      conditions.push(`picture.user_id = $${values.length + 1}`);
      values.push(filter.user_id);
    }
    if (filter.id) {
      conditions.push(`picture.id = $${values.length + 1}`);
      values.push(filter.id);
    }
    if (previewId) {
      conditions.push(`preview_uuid = $${values.length + 1}`);
      values.push(previewId);
      isPublished = "unpublished";
    }

    switch (isPublished) {
      case "published":
        conditions.push("picture.is_published = true");
        break;
      case "unpublished":
        if (
          (user && (filter.user_id == user.id || user.status == "moderator")) ||
          previewId
        ) {
          conditions.push("picture.is_published = false");
        }
        break;
      case "unpublishedWithoutRejected":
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
        filter.highlighed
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
    query += ` ORDER BY picture.created_at ${inverted ? "ASC" : "DESC"}`;
    query += ` LIMIT $${values.length + 1} OFFSET $${values.length + 2}`;

    values.push(limit);
    values.push(skip);

    const { rows } = await client.query(query, values);
    return NextResponse.json(rows);
  } catch (error) {
    console.error("Error fetching pictures:", error);
    return NextResponse.json(
      { error: "Error fetching pictures" },
      { status: 500 },
    );
  }
}
