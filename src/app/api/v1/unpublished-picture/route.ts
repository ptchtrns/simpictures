import pgConnect from "@/lib/pgConnect";
import { pgFullUnpublishedPicture } from "@/app/types/data/pgPicture";
import { NextRequest, NextResponse } from "next/server";
import { internal_checkAuth } from "@/lib/internalCheckAuth";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const ident = searchParams.get("ident") as string;

    const client = await pgConnect();
    const user = await internal_checkAuth();

    if (!user)
      return NextResponse.json(
        { error: "You do not have permission" },
        { status: 403 },
      );

    const fullPictureObject: pgFullUnpublishedPicture = (
      await client.query(
        `
      SELECT 
        picture.id,
        picture.created_at,
        picture.image, 
        usr.id AS user_id,
        usr.username AS user_username,
        usr.pfp AS user_pfp, 
        picture.aspect_ratio,
        flightsim.id AS flightsim_id, 
        flightsim.name AS flightsim_name, 
        picture.preview_hash,
        picture.usage_outside,
        picture.is_published,
        picture.callsign,
        picture.location_prefix, 
        picture.location_string,
        location.id AS location_airport_id,
        location.ident AS location_airport_icao,
        location.name AS location_airport_name, 
        airline.id AS airline_id,
        COALESCE(airline.name, picture.airline_string) AS airline_name,
        aircraft.id AS aircraft_id,
        COALESCE(aircraft.name, picture.aircraft_string) AS aircraft_name,
        picture.aircraft_registration,
        picture.flight_time,
        picture.flight_distance, 
        picture.flight_number,
        departure.id AS departure_airport_id,
        departure.ident AS departure_airport_icao, 
        departure.name AS departure_airport_name,
        arrival.id AS arrival_airport_id,
        arrival.ident AS arrival_airport_icao, 
        arrival.name AS arrival_airport_name,
        picture.description,
        COALESCE(
            jsonb_agg(
                jsonb_build_object(
                    'id', addons.id,
                    'name', COALESCE(addons.name, addons.addon_string)
                )
            ) FILTER (WHERE COALESCE(addons.name, addons.addon_string) IS NOT NULL),
            '[]'::jsonb
        ) AS addons,
        picture.moderation_status,
        picture.moderation_message
      FROM pictures AS picture
      LEFT JOIN users AS usr ON picture.user_id = usr.id
      LEFT JOIN flightsims AS flightsim ON picture.flightsim_id = flightsim.id
      LEFT JOIN airports AS location ON picture.location_airport_id = location.id
      LEFT JOIN airlines AS airline ON picture.airline_id = airline.id
      LEFT JOIN aircraft ON picture.aircraft_id = aircraft.id
      LEFT JOIN airports AS departure ON picture.departure_airport_id = departure.id
      LEFT JOIN airports AS arrival ON picture.arrival_airport_id = arrival.id
      LEFT JOIN (
          SELECT 
              addons_pictures_relations.picture_id, 
              addons.id,
              addons.name,
              addons_pictures_relations.addon_string
          FROM addons_pictures_relations
          LEFT JOIN addons ON addons_pictures_relations.addon_id = addons.id
      ) AS addons ON picture.id = addons.picture_id
      WHERE picture.id = $1
      GROUP BY picture.id, usr.id, flightsim.id, flightsim.name, location.id, location.ident, location.name, 
          airline.id, airline.name, aircraft.id, aircraft.name, departure.id, departure.ident, departure.name, 
          arrival.id, arrival.ident, arrival.name, picture.aircraft_string, picture.airline_string;
    `,
        [ident],
      )
    ).rows[0];
    if (fullPictureObject.user_id !== user.id && user.status !== "moderator")
      return NextResponse.json(
        { error: "You do not have permission" },
        { status: 403 },
      );
    return fullPictureObject
      ? NextResponse.json(fullPictureObject)
      : NextResponse.json({ error: "Error fetching picture" }, { status: 404 });
  } catch (error: unknown) {
    console.error(error);
    return NextResponse.json(
      { error: "Error fetching picture" },
      { status: 500 },
    );
  }
}
