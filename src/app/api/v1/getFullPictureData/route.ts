import dbConnect from "@/lib/dbConnect";
import { checkAuth } from "@/app/actions/auth/checkAuth";
import { pgFullPicture } from "@/app/types/data/pgPicture";
import pgConnect from "@/lib/pgConnect";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  const ident = searchParams.get('ident') as string;

  const client = await pgConnect()

  try {
    await dbConnect();
    const user = await checkAuth();

    const fullPictureObject: pgFullPicture = (await client.query(`
      SELECT 
        picture.id,
        picture.created_at,
        picture.image, 
        usr.id AS user_id,
        usr.username AS user_username,
        usr.pfp AS user_pfp, 
        usr.pfp_preview_hash AS user_pfp_preview_hash, 
        picture.aspect_ratio,
        flightsim.name AS flightsim_name, 
        picture.preview_hash,
        picture.usage_outside,
        picture.is_published,
        picture.callsign,
        picture.location_prefix, 
        picture.location_string,
        location.ident AS location_airport_icao, 
        location.name AS location_airport_name, 
        airline.name AS airline_name,
        aircraft.name AS aircraft_name, 
        picture.aircraft_registration,
        picture.flight_time,
        picture.flight_distance, 
        picture.flight_number,
        departure.ident AS departure_airport_icao, 
        departure.name AS departure_airport_name,
        arrival.ident AS arrival_airport_icao, 
        arrival.name AS arrival_airport_name,
        picture.description,
        COALESCE(comment_counts.comment_count, 0) AS comment_count, 
        COALESCE(like_counts.like_count, 0) AS like_count, 
        COALESCE(jsonb_agg(jsonb_build_object('id', addons.id, 'name', addons.name)) FILTER (WHERE addons.id IS NOT NULL), '[]'::jsonb) AS addons,
        EXISTS (
          SELECT 1
          FROM picture_likes
          WHERE picture_likes.picture_id = picture.id AND picture_likes.user_id = $1
        ) AS is_liked
      FROM pictures AS picture
      LEFT JOIN users AS usr ON picture.user_id = usr.id
      LEFT JOIN flightsims AS flightsim ON picture.flightsim_id = flightsim.id
      LEFT JOIN airports AS location ON picture.location_airport_id = location.id
      LEFT JOIN airlines AS airline ON picture.airline_id = airline.id
      LEFT JOIN aircraft ON picture.aircraft_id = aircraft.id
      LEFT JOIN airports AS departure ON picture.departure_airport_id = departure.id
      LEFT JOIN airports AS arrival ON picture.arrival_airport_id = arrival.id
      LEFT JOIN (
        SELECT picture_id, COUNT(*) AS comment_count
        FROM comments
        GROUP BY picture_id
      ) AS comment_counts ON picture.id = comment_counts.picture_id
      LEFT JOIN (
        SELECT picture_id, COUNT(*) AS like_count
        FROM picture_likes
        GROUP BY picture_id
      ) AS like_counts ON picture.id = like_counts.picture_id
      LEFT JOIN (
        SELECT addons_pictures_relations.picture_id, addons.id, addons.name
        FROM addons_pictures_relations
        INNER JOIN addons ON addons_pictures_relations.addon_id = addons.id
      ) AS addons ON picture.id = addons.picture_id
      WHERE picture.id = $2
      GROUP BY picture.id, usr.id, flightsim.name, location.id, location.ident, location.name, 
          airline.id, airline.name, aircraft.id, aircraft.name, departure.id, departure.ident, 
          departure.name, arrival.id, arrival.ident, arrival.name, comment_counts.comment_count, 
          like_counts.like_count
    `, [user?.id,ident,])).rows[0];
    return fullPictureObject ? NextResponse.json(fullPictureObject) : NextResponse.json({ error: 'Error fetching picture' }, { status: 404 });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: 'Error fetching picture' }, { status: 500 });
  }
}