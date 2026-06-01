import 'server-only';

import { pgFullPicture } from '@/app/types/data/pgPicture';
import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import pool from '@/lib/db/pool';

export async function getFullPictureData(
  id: number[] = [],
  uuids: string[] = [],
) {
  const user = await getSessionUser();

  let query = `
    SELECT
      picture.id,
      picture.created_at,
      picture.image,
      usr.id AS user_id,
      usr.username AS user_username,
      usr.pfp AS user_pfp,
      usr.pfp_preview_hash AS user_pfp_preview_hash,
      usr.pfp_storage_version AS user_pfp_storage_version,
      picture.aspect_ratio,
      flightsim.id AS flightsim_id,
      flightsim.name AS flightsim_name,
      flightsim.short_name AS flightsim_short_name,
      picture.preview_hash,
      picture.usage_outside,
      picture.is_published,
      picture.callsign,
      picture.location_prefix,
      picture.location_string,
      location.id AS location_airport_id,
      location.gps_code AS location_airport_icao,
      location.name AS location_airport_name,
      airline.id AS airline_id,
      COALESCE(airline.name, picture.airline_string) AS airline_name,
      airline.callsign AS airline_callsign,
      airline.icao AS airline_icao,
      airline.iata AS airline_iata,
      aircraft.id AS aircraft_id,
      COALESCE(aircraft.name, picture.aircraft_string) AS aircraft_name,
      aircraft.code AS aircraft_code,
      picture.aircraft_registration,
      picture.flight_time,
      picture.flight_distance,
      picture.flight_number,
      departure.id AS departure_airport_id,
      departure.gps_code AS departure_airport_icao,
      departure.name AS departure_airport_name,
      departure.municipality AS departure_airport_municipality,
      arrival.id AS arrival_airport_id,
      arrival.gps_code AS arrival_airport_icao,
      arrival.name AS arrival_airport_name,
      arrival.municipality AS arrival_airport_municipality,
      picture.description,
      picture.accent_color,
      picture.preview_uuid,
      picture.allow_appeals,
      picture.storage_version,
      COALESCE(comment_counts.comment_count, 0) AS comment_count,
      COALESCE(like_counts.like_count, 0) AS like_count,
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
      picture.moderation_message,
      picture.watermark,
      EXISTS (
        SELECT 1
        FROM picture_likes
        WHERE picture_likes.picture_id = picture.id AND picture_likes.user_id = $1
      ) AS is_liked,
      EXISTS (
        SELECT 1
        FROM highlighted_pictures
        WHERE highlighted_pictures.picture_id = picture.id
      ) AS is_highlighted
  `;

  // Add conditional fields for screeners
  if (user?.status === 'moderator') {
    query += `,
      moderator.username AS moderator_username,
      moderator.pfp AS moderator_pfp,
      moderator.pfp_preview_hash AS moderator_pfp_preview_hash,
      moderator.pfp_storage_version AS moderator_pfp_storage_version,
      picture.discord_queue_thread_url,
      picture.notes
    `;
  }

  query += `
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
        SELECT
            addons_pictures_relations.picture_id,
            addons.id,
            addons.name,
            addons_pictures_relations.addon_string
        FROM addons_pictures_relations
        LEFT JOIN addons ON addons_pictures_relations.addon_id = addons.id
    ) AS addons ON picture.id = addons.picture_id
    LEFT JOIN users AS moderator ON picture.moderation_responsible = moderator.id
    WHERE (picture.id = ANY($2) OR picture.preview_uuid = ANY($3::uuid[]))`;

  if (user?.status !== 'moderator') {
    query += `
      AND (picture.user_id = $1 OR picture.moderation_status IS DISTINCT FROM 'rejected')
    `;
  }

  query += `
    GROUP BY picture.id, usr.id, flightsim.id, flightsim.name, flightsim.short_name, location.id, location.gps_code, location.name,
        airline.id, airline.name, aircraft.id, aircraft.name, departure.id, departure.gps_code,
        departure.name, arrival.id, arrival.gps_code, arrival.name, comment_counts.comment_count,
        like_counts.like_count, moderator.id
    ORDER BY COALESCE(array_position($2, picture.id), array_position($3::uuid[], picture.preview_uuid))
  `;

  // Execute query
  const fullPictureObject: pgFullPicture[] = (
    await pool.query(query, [user?.id, id, uuids])
  ).rows;

  return fullPictureObject;
}
