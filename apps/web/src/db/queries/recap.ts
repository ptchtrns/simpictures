import 'server-only';

import {
  and,
  asc,
  count,
  desc,
  eq,
  isNotNull,
  lte,
  ne,
  not,
  sql,
  type SQL,
  type SQLWrapper,
} from 'drizzle-orm';
import { alias, unionAll } from 'drizzle-orm/pg-core';

import { db } from '../index';
import {
  addonAircraftTypes,
  addons,
  aircraftTypes,
  airlines,
  airports,
  comments,
  flightsims,
  normalizedRegistration,
  pictureLikes,
  pictures,
  users,
} from '../schema';
import { addonDisplayName, airportCode } from './data';
import { allowedSorts } from './pictures';
import { isBanned } from './users';

/*
 * Statistics of the yearly recap. Years and months are in UTC, and a picture
 * belongs to the year it was published in.
 */

const publishedAt = allowedSorts.acceptedAt(pictures);

const inYear = (time: SQLWrapper, year: number) =>
  sql`(${time} >= ${`${year}-01-01T00:00:00Z`}::timestamptz
    AND ${time} < ${`${year + 1}-01-01T00:00:00Z`}::timestamptz)`;

// Published in the year, by the member when one is given
const publishedIn = (year: number, userId?: number) =>
  and(
    eq(pictures.status, 'accepted'),
    inYear(publishedAt, year),
    userId === undefined ? undefined : eq(pictures.userId, userId),
  );

export async function selectRecapTotals(year: number) {
  const joined = and(inYear(users.createdAt, year), not(isBanned));
  const [pictureCount, likeCount, commentCount, [members]] = await Promise.all([
    db.$count(pictures, publishedIn(year)),
    db.$count(pictureLikes, inYear(pictureLikes.createdAt, year)),
    db.$count(
      comments,
      and(inYear(comments.createdAt, year), eq(comments.isDeleted, false)),
    ),
    db
      .select({
        count: count(),
        // Of the ones who set a home airport
        countries: sql<number>`COUNT(DISTINCT ${airports.isoCountry})::int`,
      })
      .from(users)
      .leftJoin(airports, eq(airports.id, users.homeAirportId))
      .where(joined),
  ]);
  return {
    pictureCount,
    likeCount,
    commentCount,
    memberCount: members.count,
    memberCountryCount: members.countries,
  };
}

/*
 * Flights of the pictures. Pictures of a member sharing the route, callsign
 * and registration are of the same flight.
 */
export async function selectRecapFlights(year: number, userId?: number) {
  // Stored as the digits of HHMM, 625 is 6 hours and 25 minutes
  const minutes = sql`(${pictures.flightTime} / 100 * 60 + ${pictures.flightTime} % 100)`;
  const flights = db
    .select({
      minutes: sql<number | null>`NULLIF(MAX(${minutes}), 0)`.as('minutes'),
      distance: sql<
        number | null
      >`NULLIF(MAX(${pictures.flightDistance}), 0)`.as('distance'),
    })
    .from(pictures)
    .where(
      and(
        publishedIn(year, userId),
        isNotNull(pictures.departureAirportId),
        isNotNull(pictures.arrivalAirportId),
      ),
    )
    .groupBy(
      pictures.userId,
      pictures.departureAirportId,
      pictures.arrivalAirportId,
      pictures.callsign,
      normalizedRegistration(pictures.aircraftRegistration),
    )
    .as('flights');
  const [totals] = await db
    .select({
      flightCount: count(),
      averageMinutes: sql<number>`COALESCE(ROUND(AVG(${flights.minutes})), 0)::int`,
      averageDistance: sql<number>`COALESCE(ROUND(AVG(${flights.distance})), 0)::int`,
      totalMinutes: sql<number>`COALESCE(SUM(${flights.minutes}), 0)::int`,
      totalDistance: sql<number>`COALESCE(SUM(${flights.distance}), 0)::int`,
    })
    .from(flights);
  return totals;
}

// Airports and countries most pictures were taken in or flown to or from,
// with the number of all of them.
export async function selectRecapVisits(
  year: number,
  limit: number,
  userId?: number,
) {
  const visits = db
    .selectDistinct({
      pictureId: sql<number>`${pictures.id}`.as('picture_id'),
      airportId: sql<number>`UNNEST(ARRAY[
        ${pictures.locationAirportId},
        ${pictures.departureAirportId},
        ${pictures.arrivalAirportId}
      ])`.as('airport_id'),
    })
    .from(pictures)
    .where(publishedIn(year, userId))
    .as('visits');
  const pictureCount = sql<number>`COUNT(DISTINCT ${visits.pictureId})::int`;
  const total = sql<number>`(COUNT(*) OVER ())::int`;
  const [topAirports, topCountries] = await Promise.all([
    db
      .select({ code: airportCode, name: airports.name, total })
      .from(visits)
      .innerJoin(airports, eq(airports.id, visits.airportId))
      .groupBy(airports.id)
      .orderBy(desc(pictureCount), asc(airports.id))
      .limit(limit),
    db
      .select({ code: sql<string>`${airports.isoCountry}`, total })
      .from(visits)
      .innerJoin(airports, eq(airports.id, visits.airportId))
      .where(isNotNull(airports.isoCountry))
      .groupBy(airports.isoCountry)
      .orderBy(desc(pictureCount), asc(airports.isoCountry))
      .limit(limit),
  ]);
  return {
    airports: topAirports,
    airportCount: topAirports[0]?.total ?? 0,
    countries: topCountries,
    countryCount: topCountries[0]?.total ?? 0,
  };
}

export type RecapEntryKind =
  'airport' | 'country' | 'airline' | 'aircraft_type' | 'registration';

/*
 * What published pictures show, a row for each entry of a picture. Airports
 * and countries are the ones the pictures were taken in, like on their pages.
 */
const picturedEntries = (condition: SQL | undefined) => {
  const entry = (kind: RecapEntryKind, key: SQLWrapper, name: SQLWrapper) => ({
    kind: sql<RecapEntryKind>`${sql.raw(`'${kind}'`)}::text`.as('kind'),
    // Last part of the entry page's URL
    key: sql<string>`${key}::text`.as('key'),
    name: sql<string>`${name}::text`.as('name'),
    pictureId: sql<number>`${pictures.id}`.mapWith(Number).as('picture_id'),
    userId: sql<number>`${pictures.userId}`.mapWith(Number).as('user_id'),
    publishedAt: sql<string>`${publishedAt}`.as('published_at'),
  });
  const registration = normalizedRegistration(pictures.aircraftRegistration);
  const takenAt = eq(airports.id, pictures.locationAirportId);

  return unionAll(
    db
      .select(entry('airport', airportCode, airports.name))
      .from(pictures)
      .innerJoin(airports, takenAt)
      .where(condition),
    db
      .select(entry('country', airports.isoCountry, airports.isoCountry))
      .from(pictures)
      .innerJoin(airports, takenAt)
      .where(and(condition, isNotNull(airports.isoCountry))),
    db
      .select(entry('airline', airlines.id, airlines.name))
      .from(pictures)
      .innerJoin(airlines, eq(airlines.id, pictures.airlineId))
      .where(condition),
    db
      .select(
        entry(
          'aircraft_type',
          aircraftTypes.designator,
          aircraftTypes.designator,
        ),
      )
      .from(pictures)
      .innerJoin(
        addonAircraftTypes,
        eq(addonAircraftTypes.addonId, pictures.aircraftAddonId),
      )
      .innerJoin(
        aircraftTypes,
        eq(aircraftTypes.id, addonAircraftTypes.aircraftTypeId),
      )
      .where(condition),
    db
      .select(
        entry(
          'registration',
          registration,
          sql`UPPER(TRIM(${pictures.aircraftRegistration}))`,
        ),
      )
      .from(pictures)
      .where(and(condition, sql`${registration} <> ''`)),
  ).as('entries');
};

// Most pictured entries of each kind.
export async function selectRecapTopEntries(year: number, limit: number) {
  const entries = picturedEntries(publishedIn(year));
  const ranked = db
    .select({
      kind: entries.kind,
      key: entries.key,
      name: sql<string>`MIN(${entries.name})`.as('entry_name'),
      pictureCount: sql<number>`COUNT(*)::int`.as('picture_count'),
      position:
        sql<number>`ROW_NUMBER() OVER (PARTITION BY ${entries.kind} ORDER BY COUNT(*) DESC, ${entries.key})`.as(
          'position',
        ),
    })
    .from(entries)
    .groupBy(entries.kind, entries.key)
    .as('ranked');
  return await db
    .select({
      kind: ranked.kind,
      key: ranked.key,
      name: ranked.name,
      pictureCount: ranked.pictureCount,
    })
    .from(ranked)
    .where(lte(ranked.position, limit))
    .orderBy(asc(ranked.kind), asc(ranked.position));
}

// Every entry on the member's pictures of the year, with how many pictures it
// has in all and whether nobody else has as many of them.
export async function selectMemberEntries(year: number, userId: number) {
  const entries = picturedEntries(publishedIn(year));
  const entry = sql`${entries.kind}, ${entries.key}`;
  const counts = db
    .select({
      kind: entries.kind,
      key: entries.key,
      userId: entries.userId,
      name: sql<string>`MIN(${entries.name})`.as('entry_name'),
      pictureCount: sql<number>`COUNT(*)::int`.as('picture_count'),
      totalCount:
        sql<number>`(SUM(COUNT(*)) OVER (PARTITION BY ${entry}))::int`.as(
          'total_count',
        ),
      isLeader: sql<boolean>`(
        RANK() OVER (PARTITION BY ${entry} ORDER BY COUNT(*) DESC) = 1
        AND COUNT(*) OVER (PARTITION BY ${entry}, COUNT(*)) = 1
      )`.as('is_leader'),
    })
    .from(entries)
    .groupBy(entries.kind, entries.key, entries.userId)
    .as('counts');
  return await db
    .select({
      kind: counts.kind,
      key: counts.key,
      name: counts.name,
      pictureCount: counts.pictureCount,
      totalCount: counts.totalCount,
      isLeader: counts.isLeader,
    })
    .from(counts)
    .where(eq(counts.userId, userId))
    .orderBy(desc(counts.pictureCount), asc(counts.name));
}

export type MemberEntryRow = Awaited<
  ReturnType<typeof selectMemberEntries>
>[number];

// Entries whose first picture ever is by the member and from the year.
export async function selectMemberFirsts(year: number, userId: number) {
  const entries = picturedEntries(eq(pictures.status, 'accepted'));
  const firsts = db
    .selectDistinctOn([entries.kind, entries.key], {
      kind: entries.kind,
      key: entries.key,
      name: entries.name,
      pictureId: entries.pictureId,
      userId: entries.userId,
      publishedAt: entries.publishedAt,
    })
    .from(entries)
    .orderBy(entries.kind, entries.key, entries.publishedAt, entries.pictureId)
    .as('firsts');
  return await db
    .select({
      kind: firsts.kind,
      key: firsts.key,
      name: firsts.name,
      pictureId: firsts.pictureId,
    })
    .from(firsts)
    .where(and(eq(firsts.userId, userId), inYear(firsts.publishedAt, year)))
    .orderBy(asc(firsts.publishedAt), asc(firsts.name));
}

export type MemberFirstRow = Awaited<
  ReturnType<typeof selectMemberFirsts>
>[number];

export async function selectRecapFlightsims(year: number) {
  return await db
    .select({
      shortName: flightsims.shortName,
      name: flightsims.name,
      pictureCount: count(),
    })
    .from(pictures)
    .innerJoin(flightsims, eq(flightsims.id, pictures.flightsimId))
    .where(publishedIn(year))
    .groupBy(flightsims.id)
    .orderBy(desc(count()), asc(flightsims.id));
}

const aircraftAddons = alias(addons, 'aircraft_addon');

// Pictures of the year by the likes they got in it, most liked first.
export async function selectRecapPictures(
  year: number,
  limit: number,
  userId?: number,
) {
  const likes = db
    .select({
      pictureId: pictureLikes.pictureId,
      likeCount: sql<number>`COUNT(*)::int`.as('year_like_count'),
    })
    .from(pictureLikes)
    .where(inYear(pictureLikes.createdAt, year))
    .groupBy(pictureLikes.pictureId)
    .as('likes');
  return await db
    .select({
      id: pictures.id,
      image: pictures.image,
      storageVersion: sql<1 | 2>`${pictures.storageVersion}`,
      previewHash: pictures.previewHash,
      aspectRatio: pictures.aspectRatio,
      likeCount: likes.likeCount,
      username: users.username,
      pfp: users.pfp,
      pfpPreviewHash: users.pfpPreviewHash,
      pfpStorageVersion: sql<1 | 2>`${users.pfpStorageVersion}`,
      // For its title
      category: pictures.category,
      subcategory: pictures.subcategory,
      aircraftName: sql<
        string | null
      >`COALESCE(${addonDisplayName(aircraftAddons.id, aircraftAddons.name)}, ${pictures.aircraftString})`,
      locationAirportIcao: airports.gpsCode,
      locationString: pictures.locationString,
      flightsimName: flightsims.name,
    })
    .from(pictures)
    .innerJoin(likes, eq(likes.pictureId, pictures.id))
    .innerJoin(users, eq(users.id, pictures.userId))
    .leftJoin(aircraftAddons, eq(aircraftAddons.id, pictures.aircraftAddonId))
    .leftJoin(airports, eq(airports.id, pictures.locationAirportId))
    .leftJoin(flightsims, eq(flightsims.id, pictures.flightsimId))
    .where(and(publishedIn(year, userId), not(isBanned)))
    .orderBy(desc(likes.likeCount), desc(pictures.id))
    .limit(limit);
}

export type RecapPictureRow = Awaited<
  ReturnType<typeof selectRecapPictures>
>[number];

export async function selectRecapMembers(year: number, limit: number) {
  return await db
    .select({
      username: users.username,
      pfp: users.pfp,
      pfpPreviewHash: users.pfpPreviewHash,
      pfpStorageVersion: sql<1 | 2>`${users.pfpStorageVersion}`,
      pictureCount: count(),
    })
    .from(pictures)
    .innerJoin(users, eq(users.id, pictures.userId))
    .where(and(publishedIn(year), not(isBanned)))
    .groupBy(users.id)
    .orderBy(desc(count()), asc(users.id))
    .limit(limit);
}

// Pictures and registrations of the member, with their place among everyone
// who published in the year. Null without pictures.
export async function selectMemberStanding(year: number, userId: number) {
  const registrationCount = sql`COUNT(DISTINCT NULLIF(${normalizedRegistration(pictures.aircraftRegistration)}, ''))`;
  const standings = db
    .select({
      userId: pictures.userId,
      pictureCount: sql<number>`COUNT(*)::int`.as('picture_count'),
      picturePlace: sql<number>`(RANK() OVER (ORDER BY COUNT(*) DESC))::int`.as(
        'picture_place',
      ),
      registrationCount: sql<number>`${registrationCount}::int`.as(
        'registration_count',
      ),
      registrationPlace:
        sql<number>`(RANK() OVER (ORDER BY ${registrationCount} DESC))::int`.as(
          'registration_place',
        ),
      contributorCount: sql<number>`(COUNT(*) OVER ())::int`.as(
        'contributor_count',
      ),
    })
    .from(pictures)
    .innerJoin(users, eq(users.id, pictures.userId))
    .where(and(publishedIn(year), not(isBanned)))
    .groupBy(pictures.userId)
    .as('standings');
  const [standing] = await db
    .select()
    .from(standings)
    .where(eq(standings.userId, userId));
  return standing ?? null;
}

// Likes the member got in the year, on any of their pictures, and who gave
// the most of them.
export async function selectMemberLikes(year: number, userId: number) {
  const [fan] = await db
    .select({
      username: users.username,
      pfp: users.pfp,
      pfpPreviewHash: users.pfpPreviewHash,
      pfpStorageVersion: sql<1 | 2>`${users.pfpStorageVersion}`,
      likeCount: count(),
      total: sql<number>`(SUM(COUNT(*)) OVER ())::int`,
    })
    .from(pictureLikes)
    .innerJoin(pictures, eq(pictures.id, pictureLikes.pictureId))
    .innerJoin(users, eq(users.id, pictureLikes.userId))
    .where(
      and(
        inYear(pictureLikes.createdAt, year),
        eq(pictures.userId, userId),
        eq(pictures.status, 'accepted'),
        ne(pictureLikes.userId, userId),
        not(isBanned),
      ),
    )
    .groupBy(users.id)
    .orderBy(desc(count()), asc(users.id))
    .limit(1);
  if (!fan) return { likeCount: 0, topFan: null };
  const { total, ...topFan } = fan;
  return { likeCount: total, topFan };
}

const departures = alias(airports, 'departures');
const arrivals = alias(airports, 'arrivals');

export async function selectMemberLongestFlight(year: number, userId: number) {
  const code = (airport: typeof departures | typeof arrivals) =>
    sql<string>`COALESCE(${airport.gpsCode}, ${airport.ident})`;
  const [flight] = await db
    .select({
      pictureId: pictures.id,
      distance: sql<number>`${pictures.flightDistance}`,
      departure: code(departures),
      arrival: code(arrivals),
    })
    .from(pictures)
    .innerJoin(departures, eq(departures.id, pictures.departureAirportId))
    .innerJoin(arrivals, eq(arrivals.id, pictures.arrivalAirportId))
    .where(and(publishedIn(year, userId), sql`${pictures.flightDistance} > 0`))
    .orderBy(desc(pictures.flightDistance), asc(pictures.id))
    .limit(1);
  return flight ?? null;
}

// Pictures of the member in each month that has any, January is 1.
export async function selectMemberMonths(year: number, userId: number) {
  const month = sql<number>`EXTRACT(MONTH FROM ${publishedAt} AT TIME ZONE 'UTC')::int`;
  return await db
    .select({ month, pictureCount: count() })
    .from(pictures)
    .where(publishedIn(year, userId))
    .groupBy(month)
    .orderBy(month);
}

export async function selectMemberSubcategories(year: number, userId: number) {
  return await db
    .select({
      subcategory: sql<
        NonNullable<typeof pictures.$inferSelect.subcategory>
      >`${pictures.subcategory}`,
      pictureCount: count(),
    })
    .from(pictures)
    .where(and(publishedIn(year, userId), isNotNull(pictures.subcategory)))
    .groupBy(pictures.subcategory)
    .orderBy(desc(count()), asc(pictures.subcategory));
}
