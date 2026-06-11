import 'server-only';

import { alias } from 'drizzle-orm/pg-core';
import { and, asc, desc, eq, gt, inArray, lt, or, sql, SQL } from 'drizzle-orm';

import type { pgFullPicture } from '@/app/types/data/pgPicture';

import { db } from '../index';
import {
  addonsPicturesRelations,
  addons,
  aircraft as aircraftTable,
  airlines,
  airports,
  comments,
  flightsims,
  highlightedPictures,
  pictureLikes,
  pictures,
  users,
} from '../schema';

export const allowedSorts = {
  created_at: pictures.createdAt,
} as const;
export type SortBy = keyof typeof allowedSorts;

export type PictureStatus =
  | 'published'
  | 'highlighted'
  | 'all'
  | 'queued'
  | 'rejected';
export type PicturesFilter = {
  user_id?: number;
  status?: PictureStatus;
};

export async function selectPictureList(
  filter: PicturesFilter,
  cursor: number | null,
  inverted: boolean,
  sortBy: SortBy,
  userId?: number | null,
  isModerator?: boolean,
) {
  const locationAirport = alias(airports, 'location');
  const canSeeHidden = userId && (filter.user_id === userId || isModerator);
  const conditions: SQL[] = [];

  if (cursor !== null) {
    conditions.push(
      inverted ? gt(pictures.id, cursor) : lt(pictures.id, cursor),
    );
  }
  if (filter.user_id) {
    conditions.push(eq(pictures.userId, filter.user_id));
  }

  switch (filter.status) {
    case 'queued':
      if (canSeeHidden) {
        conditions.push(
          eq(pictures.isPublished, false),
          eq(pictures.moderationStatus, 'queued'),
        );
        break;
      }
    // falls through when not authorized
    case 'rejected':
      if (canSeeHidden) {
        conditions.push(
          eq(pictures.isPublished, false),
          eq(pictures.moderationStatus, 'rejected'),
        );
        break;
      }
    // falls through when not authorized
    case 'all':
      if (!canSeeHidden) conditions.push(eq(pictures.isPublished, true));
      break;
    default:
    case 'published':
    case 'highlighted':
      conditions.push(eq(pictures.isPublished, true));
      break;
  }

  let q = db
    .select({
      id: pictures.id,
      user_id: pictures.userId,
      is_published: pictures.isPublished,
      image: pictures.image,
      aspect_ratio: pictures.aspectRatio,
      preview_hash: pictures.previewHash,
      username: users.username,
      pfp_preview_hash: users.pfpPreviewHash,
      pfp: users.pfp,
      created_at: pictures.createdAt,
      aircraft_registration: pictures.aircraftRegistration,
      aircraft_code: aircraftTable.code,
      location_prefix: pictures.locationPrefix,
      location_airport_icao: locationAirport.gpsCode,
      location_string: pictures.locationString,
      preview_uuid: pictures.previewUuid,
      is_highlighted: sql<boolean>`EXISTS (
        SELECT 1 FROM ${highlightedPictures}
        WHERE ${highlightedPictures.pictureId} = ${pictures.id}
      )`,
      storage_version: pictures.storageVersion,
      moderation_status: pictures.moderationStatus,
    })
    .from(pictures)
    .$dynamic();

  if (filter.status === 'highlighted') {
    q = q.innerJoin(
      highlightedPictures,
      eq(highlightedPictures.pictureId, pictures.id),
    );
  }

  const rows = await q
    .leftJoin(users, eq(pictures.userId, users.id))
    .leftJoin(aircraftTable, eq(pictures.aircraftId, aircraftTable.id))
    .leftJoin(
      locationAirport,
      eq(pictures.locationAirportId, locationAirport.id),
    )
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(
      inverted ? asc(allowedSorts[sortBy]) : desc(allowedSorts[sortBy]),
      inverted ? asc(pictures.id) : desc(pictures.id),
    )
    .limit(19);

  const hasMore = rows.length > 18;
  if (hasMore) rows.pop();
  const nextCursor = rows[rows.length - 1]?.id;

  return { rows, hasMore, nextCursor };
}

export async function selectFullPictureData(
  id: number[] = [],
  uuids: string[] = [],
  userId?: number | null,
  isModerator?: boolean,
): Promise<pgFullPicture[]> {
  const usr = alias(users, 'usr');
  const locationAirport = alias(airports, 'location');
  const departureAirport = alias(airports, 'departure');
  const arrivalAirport = alias(airports, 'arrival');
  const moderatorUser = alias(users, 'moderator');

  const commentCountsSq = db
    .select({
      pictureId: comments.pictureId,
      commentCount: sql<number>`COUNT(*)`.as('comment_count'),
    })
    .from(comments)
    .groupBy(comments.pictureId)
    .as('comment_counts');

  const likeCountsSq = db
    .select({
      pictureId: pictureLikes.pictureId,
      likeCount: sql<number>`COUNT(*)`.as('like_count'),
    })
    .from(pictureLikes)
    .groupBy(pictureLikes.pictureId)
    .as('like_counts');

  const addonsSq = db
    .select({
      pictureId: addonsPicturesRelations.pictureId,
      id: addons.id,
      name: addons.name,
      addonString: addonsPicturesRelations.addonString,
    })
    .from(addonsPicturesRelations)
    .leftJoin(addons, eq(addonsPicturesRelations.addonId, addons.id))
    .as('addons_sq');

  const visibilityClause = !isModerator
    ? or(
        userId != null ? eq(pictures.userId, userId) : undefined,
        sql`${pictures.moderationStatus} IS DISTINCT FROM 'rejected'`,
      )
    : undefined;

  const rows = await db
    .select({
      id: pictures.id,
      created_at: pictures.createdAt,
      image: pictures.image,
      user_id: usr.id,
      user_username: usr.username,
      user_pfp: usr.pfp,
      user_pfp_preview_hash: usr.pfpPreviewHash,
      user_pfp_storage_version: usr.pfpStorageVersion,
      aspect_ratio: pictures.aspectRatio,
      flightsim_id: flightsims.id,
      flightsim_name: flightsims.name,
      flightsim_short_name: flightsims.shortName,
      preview_hash: pictures.previewHash,
      usage_outside: pictures.usageOutside,
      is_published: pictures.isPublished,
      callsign: pictures.callsign,
      location_prefix: pictures.locationPrefix,
      location_string: pictures.locationString,
      location_airport_id: locationAirport.id,
      location_airport_icao: locationAirport.gpsCode,
      location_airport_name: locationAirport.name,
      airline_id: airlines.id,
      airline_name: sql<string>`COALESCE(${airlines.name}, ${pictures.airlineString})`,
      airline_callsign: airlines.callsign,
      airline_icao: airlines.icao,
      airline_iata: airlines.iata,
      aircraft_id: aircraftTable.id,
      aircraft_name: sql<string>`COALESCE(${aircraftTable.name}, ${pictures.aircraftString})`,
      aircraft_code: aircraftTable.code,
      aircraft_registration: pictures.aircraftRegistration,
      flight_time: pictures.flightTime,
      flight_distance: pictures.flightDistance,
      flight_number: pictures.flightNumber,
      departure_airport_id: departureAirport.id,
      departure_airport_icao: departureAirport.gpsCode,
      departure_airport_name: departureAirport.name,
      departure_airport_municipality: departureAirport.municipality,
      arrival_airport_id: arrivalAirport.id,
      arrival_airport_icao: arrivalAirport.gpsCode,
      arrival_airport_name: arrivalAirport.name,
      arrival_airport_municipality: arrivalAirport.municipality,
      description: pictures.description,
      accent_color: pictures.accentColor,
      preview_uuid: pictures.previewUuid,
      allow_appeals: pictures.allowAppeals,
      storage_version: pictures.storageVersion,
      comment_count: sql<number>`COALESCE(${commentCountsSq.commentCount}, 0)`,
      like_count: sql<number>`COALESCE(${likeCountsSq.likeCount}, 0)`,
      addons: sql<{ id: number | null; name: string }[]>`COALESCE(
        jsonb_agg(
          jsonb_build_object('id', ${addonsSq.id}, 'name', COALESCE(${addonsSq.name}, ${addonsSq.addonString}))
        ) FILTER (WHERE COALESCE(${addonsSq.name}, ${addonsSq.addonString}) IS NOT NULL),
        '[]'::jsonb
      )`,
      moderation_status: pictures.moderationStatus,
      moderation_message: pictures.moderationMessage,
      watermark: pictures.watermark,
      is_liked: sql<boolean>`EXISTS (
        SELECT 1 FROM ${pictureLikes}
        WHERE ${pictureLikes.pictureId} = ${pictures.id}
        AND ${pictureLikes.userId} = ${userId ?? null}
      )`,
      is_highlighted: sql<boolean>`EXISTS (
        SELECT 1 FROM ${highlightedPictures}
        WHERE ${highlightedPictures.pictureId} = ${pictures.id}
      )`,
      moderator_username: moderatorUser.username,
      moderator_pfp: moderatorUser.pfp,
      moderator_pfp_preview_hash: moderatorUser.pfpPreviewHash,
      moderator_pfp_storage_version: moderatorUser.pfpStorageVersion,
      discord_queue_thread_url: pictures.discordQueueThreadUrl,
      notes: pictures.notes,
    })
    .from(pictures)
    .leftJoin(usr, eq(pictures.userId, usr.id))
    .leftJoin(flightsims, eq(pictures.flightsimId, flightsims.id))
    .leftJoin(
      locationAirport,
      eq(pictures.locationAirportId, locationAirport.id),
    )
    .leftJoin(airlines, eq(pictures.airlineId, airlines.id))
    .leftJoin(aircraftTable, eq(pictures.aircraftId, aircraftTable.id))
    .leftJoin(
      departureAirport,
      eq(pictures.departureAirportId, departureAirport.id),
    )
    .leftJoin(arrivalAirport, eq(pictures.arrivalAirportId, arrivalAirport.id))
    .leftJoin(commentCountsSq, eq(pictures.id, commentCountsSq.pictureId))
    .leftJoin(likeCountsSq, eq(pictures.id, likeCountsSq.pictureId))
    .leftJoin(addonsSq, eq(pictures.id, addonsSq.pictureId))
    .leftJoin(
      moderatorUser,
      eq(pictures.moderationResponsible, moderatorUser.id),
    )
    .where(
      and(
        or(
          id.length > 0 ? inArray(pictures.id, id) : sql`false`,
          uuids.length > 0 ? inArray(pictures.previewUuid, uuids) : sql`false`,
        ),
        visibilityClause,
      ),
    )
    .groupBy(
      pictures.id,
      usr.id,
      flightsims.id,
      flightsims.name,
      flightsims.shortName,
      locationAirport.id,
      locationAirport.gpsCode,
      locationAirport.name,
      airlines.id,
      airlines.name,
      aircraftTable.id,
      aircraftTable.name,
      departureAirport.id,
      departureAirport.gpsCode,
      departureAirport.name,
      arrivalAirport.id,
      arrivalAirport.gpsCode,
      arrivalAirport.name,
      commentCountsSq.commentCount,
      likeCountsSq.likeCount,
      moderatorUser.id,
    ).orderBy(sql`COALESCE(
      array_position(${
        id.length > 0
          ? sql`ARRAY[${sql.join(
              id.map((v) => sql`${v}`),
              sql.raw(', '),
            )}]::bigint[]`
          : sql`ARRAY[]::bigint[]`
      }, ${pictures.id}),
      array_position(${
        uuids.length > 0
          ? sql`ARRAY[${sql.join(
              uuids.map((v) => sql`${v}`),
              sql.raw(', '),
            )}]::uuid[]`
          : sql`ARRAY[]::uuid[]`
      }, ${pictures.previewUuid})
    )`);

  return rows as unknown as pgFullPicture[];
}
