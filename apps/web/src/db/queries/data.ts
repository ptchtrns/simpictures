import 'server-only';

import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  ilike,
  inArray,
  or,
  sql,
  type AnyColumn,
  type SQL,
} from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';

import type {
  ADDON_PRICING,
  AddonType,
  DEVELOPER_TYPES,
} from '@/schemas/catalog.schema';
import { db } from '../index';
import {
  addonAircraftTypes,
  addonDevelopers,
  addonGroups,
  addonGroupsAddonsRelations,
  addonLinks,
  addonRelations,
  addons,
  addonsAirportsRelations,
  addonsFlightsimsRelations,
  addonsPicturesRelations,
  aircraftManufacturers,
  aircraftTypeModels,
  aircraftTypes,
  airlineDesignators,
  airlineIataCodes,
  airlineNames,
  airlineRelations,
  airlines,
  airports,
  developerLinks,
  developerNames,
  developers,
  flightsims,
  pictures,
  users,
} from '../schema';

// Accent-insensitive, so "turk hava yollari" finds Türk Hava Yolları.
const matchesUnaccented = (column: AnyColumn, pattern: string) =>
  sql`unaccent(${column}) ILIKE unaccent(${pattern})`;

// Every typed word has to match, in any order and in any of the fields
// `matches` checks, so "fenix a321" finds Fenix Airbus A321.
const matchesEveryWord = (
  q: string,
  matches: (word: string) => SQL | undefined,
) => and(...q.trim().split(/\s+/).filter(Boolean).map(matches));

// Airports and airlines seen on a published picture, so filter suggestions
// never lead to an empty list and only name entries pictures already show.
const airportOnPublishedPicture = sql`EXISTS (
  SELECT 1 FROM ${pictures}
  WHERE ${pictures.status} = 'accepted'
    AND ${airports.id} IN (
      ${pictures.locationAirportId},
      ${pictures.departureAirportId},
      ${pictures.arrivalAirportId}
    )
)`;

const airlineOnPublishedPicture = sql`EXISTS (
  SELECT 1 FROM ${pictures}
  WHERE ${pictures.status} = 'accepted'
    AND ${pictures.airlineId} = ${airlines.id}
)`;

export async function searchAirports(
  q: string,
  { onPublishedPictures = false }: { onPublishedPictures?: boolean } = {},
) {
  return await db
    .select({
      id: airports.id,
      name: airports.name,
      gpsCode: airports.gpsCode,
      type: airports.type,
      municipality: airports.municipality,
      isoCountry: airports.isoCountry,
    })
    .from(airports)
    .where(
      and(
        matchesEveryWord(q, (word) =>
          or(
            matchesUnaccented(airports.name, `%${word}%`),
            sql`${airports.gpsCode} = UPPER(${word})`,
            sql`${airports.ident} = UPPER(${word})`,
          ),
        ),
        // Real airports carry a 4 letter ICAO; DCS carriers use short pennant codes
        or(sql`length(${airports.gpsCode}) = 4`, eq(airports.type, 'carrier')),
        onPublishedPictures ? airportOnPublishedPicture : undefined,
      ),
    )
    .orderBy(
      sql`CASE WHEN ${q} <> '' THEN CASE WHEN ${airports.gpsCode} = UPPER(${q}) THEN 1 ELSE 2 END ELSE NULL END`,
      airports.name,
    )
    .limit(15);
}

export async function selectAirportCoordsById(id: number) {
  const result = await db
    .select({
      latitudeDeg: airports.latitudeDeg,
      longitudeDeg: airports.longitudeDeg,
    })
    .from(airports)
    .where(eq(airports.id, id))
    .limit(1);
  return result[0] ?? null;
}

// Matches brand and legal names and any current or former IATA code, ICAO
// code, callsign or alternative name.
const airlineWordMatches = (word: string) => {
  const pattern = `%${word}%`;
  return or(
    matchesUnaccented(airlines.name, pattern),
    matchesUnaccented(airlines.legalName, pattern),
    exists(
      db
        .select({ id: airlineIataCodes.id })
        .from(airlineIataCodes)
        .where(
          and(
            eq(airlineIataCodes.airlineId, airlines.id),
            ilike(airlineIataCodes.iata, pattern),
          ),
        ),
    ),
    exists(
      db
        .select({ id: airlineDesignators.id })
        .from(airlineDesignators)
        .where(
          and(
            eq(airlineDesignators.airlineId, airlines.id),
            or(
              ilike(airlineDesignators.icao, pattern),
              matchesUnaccented(airlineDesignators.callsign, pattern),
            ),
          ),
        ),
    ),
    exists(
      db
        .select({ id: airlineNames.id })
        .from(airlineNames)
        .where(
          and(
            eq(airlineNames.airlineId, airlines.id),
            matchesUnaccented(airlineNames.name, pattern),
          ),
        ),
    ),
  );
};

const airlineMatches = (q: string) => matchesEveryWord(q, airlineWordMatches);

export async function searchAirlines(
  q: string,
  { onPublishedPictures = false }: { onPublishedPictures?: boolean } = {},
) {
  return await db
    .select({
      id: airlines.id,
      name: airlines.name,
      iataCodes: currentAirlineIataCodes(airlines.id),
      designators: currentAirlineDesignators(airlines.id),
    })
    .from(airlines)
    .where(
      and(
        airlineMatches(q),
        onPublishedPictures ? airlineOnPublishedPicture : undefined,
      ),
    )
    .limit(15);
}

// Names of airlines picked in a picture filter, for its labels.
export async function selectPublishedAirlineNames(ids: number[]) {
  if (ids.length === 0) return [];
  return await db
    .select({ id: airlines.id, name: airlines.name })
    .from(airlines)
    .where(and(inArray(airlines.id, ids), airlineOnPublishedPicture));
}

// Search results of the find page. Airlines currently holding the code typed
// come first, then names starting with it.
export async function findAirlines(q: string, limit: number) {
  const code = q.trim().toUpperCase();
  const holdsCode = or(
    exists(
      db
        .select({ id: airlineDesignators.id })
        .from(airlineDesignators)
        .where(
          and(
            eq(airlineDesignators.airlineId, airlines.id),
            eq(airlineDesignators.icao, code),
            inUseToday(
              airlineDesignators.validFrom,
              airlineDesignators.validTo,
            ),
          ),
        ),
    ),
    exists(
      db
        .select({ id: airlineIataCodes.id })
        .from(airlineIataCodes)
        .where(
          and(
            eq(airlineIataCodes.airlineId, airlines.id),
            eq(airlineIataCodes.iata, code),
            inUseToday(airlineIataCodes.validFrom, airlineIataCodes.validTo),
          ),
        ),
    ),
  );
  return await db
    .select({
      id: airlines.id,
      name: airlines.name,
      legalName: airlines.legalName,
      type: airlines.type,
      country: airlines.country,
      foundedYear: airlines.foundedYear,
      ceasedYear: airlines.ceasedYear,
      iataCodes: currentAirlineIataCodes(airlines.id),
      designators: currentAirlineDesignators(airlines.id),
    })
    .from(airlines)
    .where(airlineMatches(q))
    .orderBy(
      sql`CASE WHEN ${holdsCode} THEN 0
        WHEN ${matchesUnaccented(airlines.name, `${q}%`)} THEN 1
        ELSE 2 END`,
      airlines.name,
    )
    .limit(limit);
}

export type FoundAirline = Awaited<ReturnType<typeof findAirlines>>[number];

// Whether a valid_from/valid_to row of the airline_* tables applies today.
// Ranges are half-open, valid_to is the first day no longer in use.
export const inUseToday = (validFrom: AnyColumn, validTo: AnyColumn) =>
  sql<boolean>`((${validFrom} IS NULL OR ${validFrom} <= CURRENT_DATE)
    AND (${validTo} IS NULL OR ${validTo} > CURRENT_DATE))`;

export type AirlineDesignatorInfo = {
  icao: string;
  callsign: string | null;
  note: string | null;
};

// Designators of an airline in use today as JSON, primary first.
export const currentAirlineDesignators = (airlineId: AnyColumn) =>
  sql<AirlineDesignatorInfo[]>`COALESCE((
    SELECT JSONB_AGG(
      JSONB_BUILD_OBJECT(
        'icao', ${airlineDesignators.icao},
        'callsign', ${airlineDesignators.callsign},
        'note', ${airlineDesignators.note}
      )
      ORDER BY ${airlineDesignators.isPrimary} DESC, ${airlineDesignators.id}
    )
    FROM ${airlineDesignators}
    WHERE ${airlineDesignators.airlineId} = ${airlineId}
      AND ${inUseToday(airlineDesignators.validFrom, airlineDesignators.validTo)}
  ), '[]'::jsonb)`;

// IATA codes of an airline in use today, primary first.
export const currentAirlineIataCodes = (airlineId: AnyColumn) =>
  sql<string[]>`COALESCE((
    SELECT JSONB_AGG(
      ${airlineIataCodes.iata}
      ORDER BY ${airlineIataCodes.isPrimary} DESC, ${airlineIataCodes.id}
    )
    FROM ${airlineIataCodes}
    WHERE ${airlineIataCodes.airlineId} = ${airlineId}
      AND ${inUseToday(airlineIataCodes.validFrom, airlineIataCodes.validTo)}
  ), '[]'::jsonb)`;

export async function selectAirlineById(id: number) {
  const result = await db
    .select({
      id: airlines.id,
      name: airlines.name,
      legalName: airlines.legalName,
      iataCodes: currentAirlineIataCodes(airlines.id),
      designators: currentAirlineDesignators(airlines.id),
    })
    .from(airlines)
    .where(eq(airlines.id, id))
    .limit(1);
  return result[0] ?? null;
}

const relatedAirlines = alias(airlines, 'related_airlines');

export type AirlineRowStatus = 'current' | 'former' | 'upcoming';

// Where a dated row of the airline_* tables stands today.
const rowStatus = (validFrom: AnyColumn, validTo: AnyColumn) =>
  sql<AirlineRowStatus>`CASE
    WHEN ${validFrom} > CURRENT_DATE THEN 'upcoming'
    WHEN ${inUseToday(validFrom, validTo)} THEN 'current'
    ELSE 'former' END`;

// Everything the airline page shows: the airline, its dated rows, relations
// in both directions, subsidiaries and the number of accepted pictures.
export async function selectAirlineDetails(id: number) {
  const parents = alias(airlines, 'parents');
  const [airline] = await db
    .select({
      id: airlines.id,
      name: airlines.name,
      legalName: airlines.legalName,
      type: airlines.type,
      country: airlines.country,
      foundedYear: airlines.foundedYear,
      ceasedYear: airlines.ceasedYear,
      parentId: airlines.parentId,
      parentName: parents.name,
    })
    .from(airlines)
    .leftJoin(parents, eq(airlines.parentId, parents.id))
    .where(eq(airlines.id, id))
    .limit(1);
  if (!airline) return null;

  const [
    designators,
    iataCodes,
    names,
    relations,
    incomingRelations,
    subsidiaries,
    [pictureRow],
  ] = await Promise.all([
    db
      .select({
        icao: airlineDesignators.icao,
        callsign: airlineDesignators.callsign,
        note: airlineDesignators.note,
        isPrimary: airlineDesignators.isPrimary,
        validFrom: airlineDesignators.validFrom,
        validTo: airlineDesignators.validTo,
        status: rowStatus(
          airlineDesignators.validFrom,
          airlineDesignators.validTo,
        ),
      })
      .from(airlineDesignators)
      .where(eq(airlineDesignators.airlineId, id))
      .orderBy(
        desc(airlineDesignators.isPrimary),
        sql`${airlineDesignators.validFrom} DESC NULLS LAST`,
        asc(airlineDesignators.id),
      ),
    db
      .select({
        iata: airlineIataCodes.iata,
        isPrimary: airlineIataCodes.isPrimary,
        validFrom: airlineIataCodes.validFrom,
        validTo: airlineIataCodes.validTo,
        status: rowStatus(airlineIataCodes.validFrom, airlineIataCodes.validTo),
      })
      .from(airlineIataCodes)
      .where(eq(airlineIataCodes.airlineId, id))
      .orderBy(
        desc(airlineIataCodes.isPrimary),
        sql`${airlineIataCodes.validFrom} DESC NULLS LAST`,
        asc(airlineIataCodes.id),
      ),
    db
      .select({
        kind: airlineNames.kind,
        name: airlineNames.name,
        validFrom: airlineNames.validFrom,
        validTo: airlineNames.validTo,
        status: rowStatus(airlineNames.validFrom, airlineNames.validTo),
      })
      .from(airlineNames)
      .where(eq(airlineNames.airlineId, id))
      .orderBy(
        sql`${airlineNames.validFrom} DESC NULLS LAST`,
        asc(airlineNames.id),
      ),
    db
      .select({
        kind: airlineRelations.kind,
        airlineId: airlineRelations.relatedAirlineId,
        airlineName: relatedAirlines.name,
        validFrom: airlineRelations.validFrom,
        validTo: airlineRelations.validTo,
        status: rowStatus(airlineRelations.validFrom, airlineRelations.validTo),
      })
      .from(airlineRelations)
      .innerJoin(
        relatedAirlines,
        eq(airlineRelations.relatedAirlineId, relatedAirlines.id),
      )
      .where(eq(airlineRelations.airlineId, id))
      .orderBy(
        sql`${airlineRelations.validFrom} DESC NULLS LAST`,
        asc(airlineRelations.id),
      ),
    db
      .select({
        kind: airlineRelations.kind,
        airlineId: airlineRelations.airlineId,
        airlineName: relatedAirlines.name,
        validFrom: airlineRelations.validFrom,
        validTo: airlineRelations.validTo,
        status: rowStatus(airlineRelations.validFrom, airlineRelations.validTo),
      })
      .from(airlineRelations)
      .innerJoin(
        relatedAirlines,
        eq(airlineRelations.airlineId, relatedAirlines.id),
      )
      .where(eq(airlineRelations.relatedAirlineId, id))
      .orderBy(
        sql`${airlineRelations.validFrom} DESC NULLS LAST`,
        asc(airlineRelations.id),
      ),
    db
      .select({
        id: airlines.id,
        name: airlines.name,
        ceasedYear: airlines.ceasedYear,
      })
      .from(airlines)
      .where(eq(airlines.parentId, id))
      .orderBy(asc(airlines.name)),
    db
      .select({ count: count() })
      .from(pictures)
      .where(and(eq(pictures.airlineId, id), eq(pictures.status, 'accepted'))),
  ]);

  return {
    ...airline,
    designators,
    iataCodes,
    names,
    relations,
    incomingRelations,
    subsidiaries,
    pictureCount: pictureRow?.count ?? 0,
  };
}

export type AirlineDetails = NonNullable<
  Awaited<ReturnType<typeof selectAirlineDetails>>
>;

// What the header of the airline page shows of its published pictures: the
// most liked one and how many members and simulators they come from.
export async function selectAirlinePictureSummary(airlineId: number) {
  const published = and(
    eq(pictures.airlineId, airlineId),
    eq(pictures.status, 'accepted'),
  );

  const [[featured], [totals]] = await Promise.all([
    db
      .select({
        id: pictures.id,
        image: pictures.image,
        storageVersion: sql<1 | 2>`${pictures.storageVersion}`,
        previewHash: pictures.previewHash,
        likeCount: pictures.likeCount,
        username: users.username,
      })
      .from(pictures)
      .innerJoin(users, eq(users.id, pictures.userId))
      .where(published)
      .orderBy(desc(pictures.likeCount), desc(pictures.id))
      .limit(1),
    db
      .select({
        flightsims: sql<number>`COUNT(DISTINCT ${pictures.flightsimId})::int`,
        contributors: sql<number>`COUNT(DISTINCT ${pictures.userId})::int`,
      })
      .from(pictures)
      .where(published),
  ]);

  return {
    featured: featured ?? null,
    flightsimCount: totals?.flightsims ?? 0,
    contributorCount: totals?.contributors ?? 0,
  };
}

export type AirlinePictureSummary = Awaited<
  ReturnType<typeof selectAirlinePictureSummary>
>;

const isAircraftAddon = sql<boolean>`'aircraft' = ANY(${addons.types})`;

// Name shown for an addon outside its edit form: the short names of the main
// developers followed by the name, e.g. "PMDG 737-800", so addons sharing a
// name stay apart. A name already starting with the developer's short or full
// name is shown as is. Null for a null name, so it works on left joins.
export const addonDisplayName = (addonId: AnyColumn, name: AnyColumn) =>
  sql<string>`(
    SELECT CASE
      WHEN main.short_names IS NULL
        OR STARTS_WITH(LOWER(${name}), LOWER(main.short_names))
        OR STARTS_WITH(LOWER(${name}), LOWER(main.full_names))
        THEN ${name}
      ELSE main.short_names || ' ' || ${name}
    END
    FROM (
      SELECT
        STRING_AGG(COALESCE(${developers.shortName}, ${developers.name}), ' & ' ORDER BY ${addonDevelopers.id}) AS short_names,
        STRING_AGG(${developers.name}, ' & ' ORDER BY ${addonDevelopers.id}) AS full_names
      FROM ${addonDevelopers}
      JOIN ${developers} ON ${developers.id} = ${addonDevelopers.developerId}
      WHERE ${addonDevelopers.addonId} = ${addonId}
        AND ${addonDevelopers.role} = 'main'
    ) AS main
  )`;

const displayName = addonDisplayName(addons.id, addons.name);

// Designators of the aircraft types an addon is linked to.
const addonDesignators = (addonId: AnyColumn) =>
  sql<string[]>`COALESCE((
    SELECT JSONB_AGG(${aircraftTypes.designator} ORDER BY ${aircraftTypes.designator})
    FROM ${addonAircraftTypes}
    JOIN ${aircraftTypes} ON ${aircraftTypes.id} = ${addonAircraftTypes.aircraftTypeId}
    WHERE ${addonAircraftTypes.addonId} = ${addonId}
  ), '[]'::jsonb)`;

const hasDesignatorLike = (pattern: string) =>
  exists(
    db
      .select({ id: addonAircraftTypes.id })
      .from(addonAircraftTypes)
      .innerJoin(
        aircraftTypes,
        eq(aircraftTypes.id, addonAircraftTypes.aircraftTypeId),
      )
      .where(
        and(
          eq(addonAircraftTypes.addonId, addons.id),
          ilike(aircraftTypes.designator, pattern),
        ),
      ),
  );

// Whether the full, short, legal or any other name of the developer matches.
const developerNameLike = (pattern: string) =>
  or(
    matchesUnaccented(developers.name, pattern),
    matchesUnaccented(developers.shortName, pattern),
    matchesUnaccented(developers.legalName, pattern),
    exists(
      db
        .select({ id: developerNames.id })
        .from(developerNames)
        .where(
          and(
            eq(developerNames.developerId, developers.id),
            matchesUnaccented(developerNames.name, pattern),
          ),
        ),
    ),
  );

const hasMainDeveloperLike = (pattern: string) =>
  exists(
    db
      .select({ id: addonDevelopers.id })
      .from(addonDevelopers)
      .innerJoin(developers, eq(developers.id, addonDevelopers.developerId))
      .where(
        and(
          eq(addonDevelopers.addonId, addons.id),
          eq(addonDevelopers.role, 'main'),
          developerNameLike(pattern),
        ),
      ),
  );

const hasAirportLike = (pattern: string) =>
  exists(
    db
      .select({ id: addonsAirportsRelations.id })
      .from(addonsAirportsRelations)
      .innerJoin(airports, eq(airports.id, addonsAirportsRelations.airportId))
      .where(
        and(
          eq(addonsAirportsRelations.addonId, addons.id),
          ilike(airports.gpsCode, pattern),
        ),
      ),
  );

// Addons linked to the sim, with any compatibility.
const inFlightsim = (flightsimId: number) =>
  exists(
    db
      .select({ id: addonsFlightsimsRelations.id })
      .from(addonsFlightsimsRelations)
      .where(
        and(
          eq(addonsFlightsimsRelations.addonId, addons.id),
          eq(addonsFlightsimsRelations.flightsimId, flightsimId),
        ),
      ),
  );

// Accepted pictures showing an addon, as their aircraft or as an addon.
export const addonPictureCount = (addonId: AnyColumn) =>
  sql<number>`(
    SELECT COUNT(*)::int FROM ${pictures}
    WHERE ${pictures.status} = 'accepted'
      AND (${pictures.aircraftAddonId} = ${addonId}
        OR EXISTS (
          SELECT 1 FROM ${addonsPicturesRelations}
          WHERE ${addonsPicturesRelations.pictureId} = ${pictures.id}
            AND ${addonsPicturesRelations.addonId} = ${addonId}
        ))
  )`;

// Aircraft picker of the upload and screening forms: aircraft addons of the
// picture's sim, by name, main developer or type designator.
export async function searchAircraft(q: string, flightsimId: number) {
  return await db
    .select({
      id: addons.id,
      name: displayName,
    })
    .from(addons)
    .where(
      and(
        isAircraftAddon,
        inFlightsim(flightsimId),
        matchesEveryWord(q, (word) =>
          or(
            ilike(addons.name, `%${word}%`),
            hasMainDeveloperLike(`%${word}%`),
            hasDesignatorLike(`${word}%`),
          ),
        ),
      ),
    )
    .orderBy(asc(displayName))
    .limit(15);
}

// Addon picker of the upload and screening forms: addons of the picture's
// sim other than aircraft, by name, main developer or airport ICAO.
export async function searchAddons(q: string, flightsimId: number) {
  return await db
    .select({
      id: addons.id,
      name: displayName,
    })
    .from(addons)
    .where(
      and(
        sql`NOT ${isAircraftAddon}`,
        inFlightsim(flightsimId),
        matchesEveryWord(q, (word) =>
          or(
            ilike(addons.name, `%${word}%`),
            hasMainDeveloperLike(`%${word}%`),
            hasAirportLike(`%${word}%`),
          ),
        ),
      ),
    )
    .orderBy(asc(displayName))
    .limit(15);
}

export type AddonSearchFilters = {
  q: string;
  flightsimId?: number;
  type?: AddonType;
  pricing?: (typeof ADDON_PRICING)[number]['value'];
  developerId?: number;
};

// Search results of the find page, also the addon picker of the database
// forms. Most pictured first.
export async function findAddons(filters: AddonSearchFilters, limit: number) {
  const { q, flightsimId, type, pricing, developerId } = filters;
  const pictureCount = addonPictureCount(addons.id);
  return await db
    .select({
      id: addons.id,
      name: displayName,
      types: addons.types,
      pricing: addons.pricing,
      releaseDate: addons.releaseDate,
      designators: addonDesignators(addons.id),
      pictureCount,
    })
    .from(addons)
    .where(
      and(
        matchesEveryWord(q, (word) =>
          or(
            ilike(addons.name, `%${word}%`),
            hasMainDeveloperLike(`%${word}%`),
            hasAirportLike(word),
            hasDesignatorLike(word),
          ),
        ),
        flightsimId !== undefined ? inFlightsim(flightsimId) : undefined,
        type ? sql`${type}::addon_type = ANY(${addons.types})` : undefined,
        pricing ? eq(addons.pricing, pricing) : undefined,
        developerId !== undefined
          ? exists(
              db
                .select({ id: addonDevelopers.id })
                .from(addonDevelopers)
                .where(
                  and(
                    eq(addonDevelopers.addonId, addons.id),
                    eq(addonDevelopers.developerId, developerId),
                  ),
                ),
            )
          : undefined,
      ),
    )
    .orderBy(desc(pictureCount), asc(displayName), asc(addons.id))
    .limit(limit);
}

export type FoundAddon = Awaited<ReturnType<typeof findAddons>>[number];

// Search results of the find page, also the developer picker of the database
// forms. Searches every name, full or short names starting with the query
// first.
export async function findDevelopers(
  filters: { q: string; type?: (typeof DEVELOPER_TYPES)[number]['value'] },
  limit: number,
) {
  const { q, type } = filters;
  return await db
    .select({
      id: developers.id,
      name: developers.name,
      type: developers.type,
      addonCount: sql<number>`(
        SELECT COUNT(*)::int FROM ${addonDevelopers}
        WHERE ${addonDevelopers.developerId} = ${developers.id}
      )`,
    })
    .from(developers)
    .where(
      and(
        q ? developerNameLike(`%${q}%`) : undefined,
        type ? eq(developers.type, type) : undefined,
      ),
    )
    .orderBy(
      // Short names are often NULL, which would sort first
      sql`COALESCE(${or(
        matchesUnaccented(developers.name, `${q}%`),
        matchesUnaccented(developers.shortName, `${q}%`),
      )}, FALSE) DESC`,
      asc(developers.name),
    )
    .limit(limit);
}

export type FoundDeveloper = Awaited<ReturnType<typeof findDevelopers>>[number];

// Manufacturer and model names of an aircraft type, e.g. "AIRBUS A-320".
const aircraftTypeModelNames = (aircraftTypeId: AnyColumn) =>
  sql<string[]>`COALESCE((
    SELECT JSONB_AGG(${aircraftManufacturers.name} || ' ' || ${aircraftTypeModels.model}
      ORDER BY ${aircraftTypeModels.id})
    FROM ${aircraftTypeModels}
    JOIN ${aircraftManufacturers}
      ON ${aircraftManufacturers.id} = ${aircraftTypeModels.aircraftManufacturerId}
    WHERE ${aircraftTypeModels.aircraftTypeId} = ${aircraftTypeId}
  ), '[]'::jsonb)`;

const relatedAddons = alias(addons, 'related_addons');
const relatedDisplayName = addonDisplayName(
  relatedAddons.id,
  relatedAddons.name,
);

const selectLinks = (owner: SQL) =>
  db
    .select({
      kind: addonLinks.kind,
      url: addonLinks.url,
      flightsimId: addonLinks.flightsimId,
      flightsimName: flightsims.name,
    })
    .from(addonLinks)
    .leftJoin(flightsims, eq(flightsims.id, addonLinks.flightsimId))
    .where(owner)
    .orderBy(asc(addonLinks.id));

// Everything the addon page and its edit form show.
export async function selectAddonDetails(id: number) {
  const [addon] = await db
    .select({
      id: addons.id,
      name: addons.name,
      displayName,
      types: addons.types,
      pricing: addons.pricing,
      releaseDate: addons.releaseDate,
      pictureCount: addonPictureCount(addons.id),
    })
    .from(addons)
    .where(eq(addons.id, id))
    .limit(1);
  if (!addon) return null;

  const [
    addonDeveloperRows,
    flightsimRows,
    aircraftTypeRows,
    airportRows,
    relations,
    incomingRelations,
    groups,
    links,
  ] = await Promise.all([
    db
      .select({
        developerId: developers.id,
        name: developers.name,
        role: addonDevelopers.role,
      })
      .from(addonDevelopers)
      .innerJoin(developers, eq(developers.id, addonDevelopers.developerId))
      .where(eq(addonDevelopers.addonId, id))
      .orderBy(asc(addonDevelopers.id)),
    db
      .select({
        flightsimId: flightsims.id,
        name: flightsims.name,
        compatibility: addonsFlightsimsRelations.compatibility,
        note: addonsFlightsimsRelations.note,
        includedWithSim: addonsFlightsimsRelations.includedWithSim,
      })
      .from(addonsFlightsimsRelations)
      .innerJoin(
        flightsims,
        eq(flightsims.id, addonsFlightsimsRelations.flightsimId),
      )
      .where(eq(addonsFlightsimsRelations.addonId, id))
      .orderBy(asc(flightsims.id)),
    db
      .select({
        id: aircraftTypes.id,
        designator: aircraftTypes.designator,
        models: aircraftTypeModelNames(aircraftTypes.id),
      })
      .from(addonAircraftTypes)
      .innerJoin(
        aircraftTypes,
        eq(aircraftTypes.id, addonAircraftTypes.aircraftTypeId),
      )
      .where(eq(addonAircraftTypes.addonId, id))
      .orderBy(asc(aircraftTypes.designator)),
    db
      .select({
        id: airports.id,
        gpsCode: airports.gpsCode,
        name: airports.name,
      })
      .from(addonsAirportsRelations)
      .innerJoin(airports, eq(airports.id, addonsAirportsRelations.airportId))
      .where(eq(addonsAirportsRelations.addonId, id))
      .orderBy(asc(airports.gpsCode)),
    db
      .select({
        kind: addonRelations.kind,
        addonId: relatedAddons.id,
        addonName: relatedDisplayName,
      })
      .from(addonRelations)
      .innerJoin(
        relatedAddons,
        eq(relatedAddons.id, addonRelations.relatedAddonId),
      )
      .where(eq(addonRelations.addonId, id))
      .orderBy(asc(addonRelations.kind), asc(relatedDisplayName)),
    db
      .select({
        kind: addonRelations.kind,
        addonId: relatedAddons.id,
        addonName: relatedDisplayName,
      })
      .from(addonRelations)
      .innerJoin(relatedAddons, eq(relatedAddons.id, addonRelations.addonId))
      .where(eq(addonRelations.relatedAddonId, id))
      .orderBy(asc(addonRelations.kind), asc(relatedDisplayName)),
    db
      .select({
        id: addonGroups.id,
        name: addonGroups.name,
        kind: addonGroups.kind,
      })
      .from(addonGroupsAddonsRelations)
      .innerJoin(
        addonGroups,
        eq(addonGroups.id, addonGroupsAddonsRelations.addonGroupId),
      )
      .where(eq(addonGroupsAddonsRelations.addonId, id))
      .orderBy(asc(addonGroups.name)),
    selectLinks(eq(addonLinks.addonId, id)),
  ]);

  return {
    ...addon,
    developers: addonDeveloperRows,
    flightsims: flightsimRows,
    aircraftTypes: aircraftTypeRows,
    airports: airportRows,
    relations,
    incomingRelations,
    groups,
    links,
  };
}

export type AddonDetails = NonNullable<
  Awaited<ReturnType<typeof selectAddonDetails>>
>;

// Addon copied from a row of the retired aircraft table, for old audit_log
// entries that point to the aircraft.
export async function selectAddonIdByLegacyAircraftId(aircraftId: number) {
  const [row] = await db
    .select({ id: addons.id })
    .from(addons)
    .where(eq(addons.legacyAircraftId, aircraftId))
    .limit(1);
  return row?.id ?? null;
}

// Everything the developer page and its edit form show.
export async function selectDeveloperDetails(id: number) {
  const [developer] = await db
    .select({
      id: developers.id,
      name: developers.name,
      shortName: developers.shortName,
      legalName: developers.legalName,
      type: developers.type,
    })
    .from(developers)
    .where(eq(developers.id, id))
    .limit(1);
  if (!developer) return null;

  const developerAddonIds = db
    .select({ id: addonDevelopers.addonId })
    .from(addonDevelopers)
    .where(eq(addonDevelopers.developerId, id));

  const [names, links, addonRows, flightsimRows, [pictureRow]] =
    await Promise.all([
      db
        .select({ kind: developerNames.kind, name: developerNames.name })
        .from(developerNames)
        .where(eq(developerNames.developerId, id))
        .orderBy(asc(developerNames.id)),
      db
        .select({ kind: developerLinks.kind, url: developerLinks.url })
        .from(developerLinks)
        .where(eq(developerLinks.developerId, id))
        .orderBy(asc(developerLinks.id)),
      db
        .select({
          id: addons.id,
          name: displayName,
          types: addons.types,
          role: addonDevelopers.role,
        })
        .from(addonDevelopers)
        .innerJoin(addons, eq(addons.id, addonDevelopers.addonId))
        .where(eq(addonDevelopers.developerId, id))
        .orderBy(asc(displayName), asc(addons.id)),
      db
        .select({ id: flightsims.id, name: flightsims.name })
        .from(flightsims)
        .where(eq(flightsims.developerId, id))
        .orderBy(asc(flightsims.id)),
      db
        .select({ count: count() })
        .from(pictures)
        .where(
          and(
            eq(pictures.status, 'accepted'),
            or(
              inArray(pictures.aircraftAddonId, developerAddonIds),
              exists(
                db
                  .select({ id: addonsPicturesRelations.id })
                  .from(addonsPicturesRelations)
                  .where(
                    and(
                      eq(addonsPicturesRelations.pictureId, pictures.id),
                      inArray(
                        addonsPicturesRelations.addonId,
                        developerAddonIds,
                      ),
                    ),
                  ),
              ),
            ),
          ),
        ),
    ]);

  return {
    ...developer,
    names,
    links,
    addons: addonRows,
    flightsims: flightsimRows,
    pictureCount: pictureRow?.count ?? 0,
  };
}

export type DeveloperDetails = NonNullable<
  Awaited<ReturnType<typeof selectDeveloperDetails>>
>;

// Everything the addon group page and its edit form show.
export async function selectAddonGroupDetails(id: number) {
  const [group] = await db
    .select({
      id: addonGroups.id,
      name: addonGroups.name,
      kind: addonGroups.kind,
      pricing: addonGroups.pricing,
      releaseDate: addonGroups.releaseDate,
      description: addonGroups.description,
    })
    .from(addonGroups)
    .where(eq(addonGroups.id, id))
    .limit(1);
  if (!group) return null;

  const [addonRows, links] = await Promise.all([
    db
      .select({
        id: addons.id,
        name: displayName,
        types: addons.types,
      })
      .from(addonGroupsAddonsRelations)
      .innerJoin(addons, eq(addons.id, addonGroupsAddonsRelations.addonId))
      .where(eq(addonGroupsAddonsRelations.addonGroupId, id))
      .orderBy(asc(displayName), asc(addons.id)),
    selectLinks(eq(addonLinks.addonGroupId, id)),
  ]);

  return { ...group, addons: addonRows, links };
}

export type AddonGroupDetails = NonNullable<
  Awaited<ReturnType<typeof selectAddonGroupDetails>>
>;

// Whole catalog listings of the database pages, ordered by name.
export async function selectAirlineIndex() {
  return await db
    .select({ id: airlines.id, name: airlines.name, country: airlines.country })
    .from(airlines)
    .orderBy(asc(airlines.name), asc(airlines.id));
}

export async function selectAddonIndex() {
  return await db
    .select({ id: addons.id, name: displayName, types: addons.types })
    .from(addons)
    .orderBy(asc(displayName), asc(addons.id));
}

// Addon listings grouped by a linked entry, one row per link, ordered by the
// group and then the addon name. The addon is null for a group without any.
export type AddonIndexRow = {
  groupId: number;
  groupName: string;
  id: number | null;
  name: string | null;
};

// Empty groups included.
export async function selectAddonIndexByGroup(): Promise<AddonIndexRow[]> {
  return await db
    .select({
      groupId: addonGroups.id,
      groupName: addonGroups.name,
      id: addons.id,
      name: displayName,
    })
    .from(addonGroups)
    .leftJoin(
      addonGroupsAddonsRelations,
      eq(addonGroupsAddonsRelations.addonGroupId, addonGroups.id),
    )
    .leftJoin(addons, eq(addons.id, addonGroupsAddonsRelations.addonId))
    .orderBy(asc(addonGroups.name), asc(addonGroups.id), asc(displayName));
}

export async function selectAddonIndexByFlightsim(): Promise<AddonIndexRow[]> {
  return await db
    .select({
      groupId: flightsims.id,
      groupName: flightsims.name,
      id: addons.id,
      name: displayName,
    })
    .from(addonsFlightsimsRelations)
    .innerJoin(addons, eq(addons.id, addonsFlightsimsRelations.addonId))
    .innerJoin(
      flightsims,
      eq(flightsims.id, addonsFlightsimsRelations.flightsimId),
    )
    .orderBy(asc(flightsims.name), asc(flightsims.id), asc(displayName));
}

// Every developer role counts. Developers without addons, such as sim makers,
// are included.
export async function selectAddonIndexByDeveloper(): Promise<AddonIndexRow[]> {
  return await db
    .select({
      groupId: developers.id,
      groupName: developers.name,
      id: addons.id,
      name: displayName,
    })
    .from(developers)
    .leftJoin(addonDevelopers, eq(addonDevelopers.developerId, developers.id))
    .leftJoin(addons, eq(addons.id, addonDevelopers.addonId))
    .orderBy(asc(developers.name), asc(developers.id), asc(displayName));
}

// Aircraft, mods and soundpacks of each type, titled by the designator and
// model names, e.g. "A320, AIRBUS A-320".
export async function selectAddonIndexByAircraftType(): Promise<
  AddonIndexRow[]
> {
  const rows = await db
    .select({
      groupId: aircraftTypes.id,
      designator: aircraftTypes.designator,
      models: aircraftTypeModelNames(aircraftTypes.id),
      id: addons.id,
      name: displayName,
    })
    .from(addonAircraftTypes)
    .innerJoin(addons, eq(addons.id, addonAircraftTypes.addonId))
    .innerJoin(
      aircraftTypes,
      eq(aircraftTypes.id, addonAircraftTypes.aircraftTypeId),
    )
    .orderBy(asc(aircraftTypes.designator), asc(displayName));
  return rows.map(({ designator, models, ...row }) => ({
    ...row,
    groupName: [designator, ...models].join(', '),
  }));
}

// Titled by ICAO code and name, e.g. "EFHK, Helsinki Vantaa Airport".
export async function selectAddonIndexByAirport(): Promise<AddonIndexRow[]> {
  return await db
    .select({
      groupId: airports.id,
      groupName: sql<string>`CONCAT_WS(', ', ${airports.gpsCode}, ${airports.name})`,
      id: addons.id,
      name: displayName,
    })
    .from(addonsAirportsRelations)
    .innerJoin(addons, eq(addons.id, addonsAirportsRelations.addonId))
    .innerJoin(airports, eq(airports.id, addonsAirportsRelations.airportId))
    .orderBy(asc(airports.gpsCode), asc(airports.name), asc(displayName));
}

export async function searchFlightsims(q: string) {
  return await db
    .select({
      id: flightsims.id,
      name: flightsims.name,
      pictureCount: sql<number>`COUNT(${pictures.id})`,
    })
    .from(flightsims)
    .leftJoin(pictures, eq(flightsims.id, pictures.flightsimId))
    .where(
      or(
        ilike(flightsims.name, `%${q}%`),
        ilike(flightsims.shortName, `%${q}%`),
      ),
    )
    .groupBy(flightsims.id, flightsims.name)
    .orderBy(sql`COUNT(${pictures.id}) DESC`)
    .limit(15);
}

// Public totals for the support page.
export async function selectSiteTotals() {
  const [[pictureRow], [addonRow], [airlineRow]] = await Promise.all([
    db
      .select({ count: count() })
      .from(pictures)
      .where(eq(pictures.status, 'accepted')),
    db.select({ count: count() }).from(addons),
    db.select({ count: count() }).from(airlines),
  ]);
  return {
    pictures: pictureRow?.count ?? 0,
    addons: addonRow?.count ?? 0,
    airlines: airlineRow?.count ?? 0,
  };
}
