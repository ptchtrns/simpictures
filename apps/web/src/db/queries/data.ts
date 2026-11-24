import 'server-only';

import {
  and,
  asc,
  count,
  countDistinct,
  desc,
  eq,
  exists,
  ilike,
  inArray,
  ne,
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
  normalizedRegistration,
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

// Real airports carry a 4 letter ICAO; DCS carriers use short pennant codes
const isPickableAirport = or(
  sql`length(${airports.gpsCode}) = 4`,
  eq(airports.type, 'carrier'),
);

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
        isPickableAirport,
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
// in both directions and subsidiaries.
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
  ]);

  return {
    ...airline,
    designators,
    iataCodes,
    names,
    relations,
    incomingRelations,
    subsidiaries,
  };
}

export type AirlineDetails = NonNullable<
  Awaited<ReturnType<typeof selectAirlineDetails>>
>;

// What an entry page shows of its published pictures: the most liked one, how
// many there are and how many members and simulators they come from.
async function selectPictureSummary(ofEntry: SQL | undefined) {
  const published = and(ofEntry, eq(pictures.status, 'accepted'));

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
        pictures: count(),
        flightsims: sql<number>`COUNT(DISTINCT ${pictures.flightsimId})::int`,
        contributors: sql<number>`COUNT(DISTINCT ${pictures.userId})::int`,
      })
      .from(pictures)
      .where(published),
  ]);

  return {
    featured: featured ?? null,
    pictureCount: totals?.pictures ?? 0,
    flightsimCount: totals?.flightsims ?? 0,
    contributorCount: totals?.contributors ?? 0,
  };
}

export type PictureSummary = Awaited<ReturnType<typeof selectPictureSummary>>;

export const selectAirlinePictureSummary = (airlineId: number) =>
  selectPictureSummary(eq(pictures.airlineId, airlineId));

// Whether a picture shows any of the addons, as its aircraft or as an addon.
const showsAddon = (addonIds: number[]) =>
  or(
    inArray(pictures.aircraftAddonId, addonIds),
    exists(
      db
        .select({ id: addonsPicturesRelations.id })
        .from(addonsPicturesRelations)
        .where(
          and(
            eq(addonsPicturesRelations.pictureId, pictures.id),
            inArray(addonsPicturesRelations.addonId, addonIds),
          ),
        ),
    ),
  );

export const selectAddonPictureSummary = (addonIds: number[]) =>
  selectPictureSummary(showsAddon(addonIds));

// Whether a picture was taken at the airport, departs from or arrives at it.
export const showsAirport = (airportId: number) =>
  or(
    eq(pictures.locationAirportId, airportId),
    eq(pictures.departureAirportId, airportId),
    eq(pictures.arrivalAirportId, airportId),
  )!;

export const takenInCountry = (country: string) =>
  inArray(
    pictures.locationAirportId,
    db
      .select({ id: airports.id })
      .from(airports)
      .where(eq(airports.isoCountry, country)),
  );

// Whether the aircraft addon of a picture is of any of the types.
export const showsAircraftTypes = (designators: string[]) =>
  inArray(
    pictures.aircraftAddonId,
    db
      .select({ id: addonAircraftTypes.addonId })
      .from(addonAircraftTypes)
      .innerJoin(
        aircraftTypes,
        eq(aircraftTypes.id, addonAircraftTypes.aircraftTypeId),
      )
      .where(inArray(aircraftTypes.designator, designators)),
  );

export const showsAirframe = (registration: string) =>
  eq(
    normalizedRegistration(pictures.aircraftRegistration),
    normalizedRegistration(registration),
  );

export const selectAirportPictureSummary = (airportId: number) =>
  selectPictureSummary(showsAirport(airportId));

export const selectCountryPictureSummary = (country: string) =>
  selectPictureSummary(takenInCountry(country));

export const selectAircraftTypePictureSummary = (designator: string) =>
  selectPictureSummary(showsAircraftTypes([designator]));

export const selectAirframePictureSummary = (registration: string) =>
  selectPictureSummary(showsAirframe(registration));

export const selectFlightsimPictureSummary = (flightsimId: number) =>
  selectPictureSummary(eq(pictures.flightsimId, flightsimId));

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

  const [names, links, addonRows, flightsimRows] = await Promise.all([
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
  ]);

  return {
    ...developer,
    names,
    links,
    addons: addonRows,
    flightsims: flightsimRows,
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

// Addons as listed on entry pages, by name.
const selectListedAddons = (condition: SQL | undefined) =>
  db
    .select({ id: addons.id, name: displayName, types: addons.types })
    .from(addons)
    .where(condition)
    .orderBy(asc(displayName), asc(addons.id));

const airportLabel = sql<string>`CONCAT_WS(', ', COALESCE(${airports.gpsCode}, ${airports.ident}), ${airports.name})`;

// Great-circle distance between an airport row and a point, in nautical miles.
const airportDistanceNm = (latitudeDeg: number, longitudeDeg: number) =>
  sql<number>`(2 * 6371 / 1.852 * ASIN(SQRT(LEAST(1,
    POWER(SIN(RADIANS(${airports.latitudeDeg} - ${latitudeDeg}::float8) / 2), 2)
    + COS(RADIANS(${latitudeDeg}::float8)) * COS(RADIANS(${airports.latitudeDeg}))
      * POWER(SIN(RADIANS(${airports.longitudeDeg} - ${longitudeDeg}::float8) / 2), 2)
  ))))`;

const NEARBY_AIRPORT_LIMIT = 6;
const NEARBY_AIRPORT_NM = 100;

// Everything the airport page shows. Found by ICAO code first, as some airports
// without one have an ident that is the code of another.
export async function selectAirportDetails(code: string) {
  const findBy = async (column: AnyColumn) => {
    const [airport] = await db
      .select({
        id: airports.id,
        name: airports.name,
        ident: airports.ident,
        gpsCode: airports.gpsCode,
        iataCode: airports.iataCode,
        type: airports.type,
        municipality: airports.municipality,
        isoCountry: airports.isoCountry,
        elevationFt: airports.elevationFt,
        latitudeDeg: airports.latitudeDeg,
        longitudeDeg: airports.longitudeDeg,
      })
      .from(airports)
      .where(eq(column, code))
      .limit(1);
    return airport;
  };
  const airport =
    (await findBy(airports.gpsCode)) ?? (await findBy(airports.ident));
  if (!airport) return null;

  const countBy = (column: AnyColumn) =>
    sql<number>`COUNT(*) FILTER (WHERE ${column} = ${airport.id})::int`;
  const distanceNm = airportDistanceNm(
    airport.latitudeDeg,
    airport.longitudeDeg,
  );

  const [[pictureCounts], addonRows, nearbyAirports] = await Promise.all([
    db
      .select({
        taken: countBy(pictures.locationAirportId),
        departures: countBy(pictures.departureAirportId),
        arrivals: countBy(pictures.arrivalAirportId),
      })
      .from(pictures)
      .where(and(showsAirport(airport.id), eq(pictures.status, 'accepted'))),
    selectListedAddons(
      inArray(
        addons.id,
        db
          .select({ id: addonsAirportsRelations.addonId })
          .from(addonsAirportsRelations)
          .where(eq(addonsAirportsRelations.airportId, airport.id)),
      ),
    ),
    db
      .select({ id: airports.id, name: airportLabel, distanceNm })
      .from(airports)
      .where(
        and(
          inArray(airports.type, ['large_airport', 'medium_airport']),
          ne(airports.id, airport.id),
          sql`${distanceNm} <= ${NEARBY_AIRPORT_NM}`,
        ),
      )
      .orderBy(asc(distanceNm))
      .limit(NEARBY_AIRPORT_LIMIT),
  ]);

  return {
    ...airport,
    pictureCounts: pictureCounts ?? { taken: 0, departures: 0, arrivals: 0 },
    addons: addonRows,
    nearbyAirports,
  };
}

export type AirportDetails = NonNullable<
  Awaited<ReturnType<typeof selectAirportDetails>>
>;

// Everything the aircraft type page shows.
export async function selectAircraftTypeDetails(designator: string) {
  const [type] = await db
    .select({
      id: aircraftTypes.id,
      designator: aircraftTypes.designator,
      withdrawnAt: aircraftTypes.withdrawnAt,
      class: aircraftTypes.class,
      fixedWingType: aircraftTypes.fixedWingType,
      engineCount: aircraftTypes.engineCount,
      enginesCoupled: aircraftTypes.enginesCoupled,
      engineType: aircraftTypes.engineType,
      weightClass: aircraftTypes.weightClass,
      weightClassPlus: aircraftTypes.weightClassPlus,
      wtc: aircraftTypes.wtc,
    })
    .from(aircraftTypes)
    .where(eq(aircraftTypes.designator, designator))
    .limit(1);
  if (!type) return null;

  const [models, addonRows] = await Promise.all([
    db
      .select({
        manufacturer: aircraftManufacturers.name,
        model: aircraftTypeModels.model,
      })
      .from(aircraftTypeModels)
      .innerJoin(
        aircraftManufacturers,
        eq(aircraftManufacturers.id, aircraftTypeModels.aircraftManufacturerId),
      )
      .where(eq(aircraftTypeModels.aircraftTypeId, type.id))
      .orderBy(asc(aircraftTypeModels.id)),
    selectListedAddons(
      inArray(
        addons.id,
        db
          .select({ id: addonAircraftTypes.addonId })
          .from(addonAircraftTypes)
          .where(eq(addonAircraftTypes.aircraftTypeId, type.id)),
      ),
    ),
  ]);

  return { ...type, models, addons: addonRows };
}

export type AircraftTypeDetails = NonNullable<
  Awaited<ReturnType<typeof selectAircraftTypeDetails>>
>;

// Aircraft and airports of published pictures, most pictured first.
const selectPicturedAircraft = (condition: SQL | undefined) =>
  db
    .select({ id: addons.id, name: displayName, pictureCount: count() })
    .from(pictures)
    .innerJoin(addons, eq(addons.id, pictures.aircraftAddonId))
    .where(and(condition, eq(pictures.status, 'accepted')))
    .groupBy(addons.id)
    .orderBy(desc(count()), asc(addons.id));

const selectPicturedAirports = (condition: SQL | undefined) =>
  db
    .select({ id: airports.id, name: airportLabel, pictureCount: count() })
    .from(pictures)
    .innerJoin(airports, eq(airports.id, pictures.locationAirportId))
    .where(and(condition, eq(pictures.status, 'accepted')))
    .groupBy(airports.id)
    .orderBy(desc(count()), asc(airports.id));

export type PicturedEntry = { id: number; name: string; pictureCount: number };

const MOST_PICTURED_LIMIT = 12;

// Everything the flight simulator page shows.
export async function selectFlightsimDetails(shortName: string) {
  const [flightsim] = await db
    .select({
      id: flightsims.id,
      name: flightsims.name,
      developerId: developers.id,
      developerName: developers.name,
    })
    .from(flightsims)
    .innerJoin(developers, eq(developers.id, flightsims.developerId))
    .where(eq(flightsims.shortName, shortName))
    .limit(1);
  if (!flightsim) return null;
  const { id } = flightsim;

  const [addonRows, topAirports, topAircraft] = await Promise.all([
    db
      .select({
        id: addons.id,
        name: displayName,
        types: addons.types,
        compatibility: addonsFlightsimsRelations.compatibility,
        includedWithSim: addonsFlightsimsRelations.includedWithSim,
      })
      .from(addonsFlightsimsRelations)
      .innerJoin(addons, eq(addons.id, addonsFlightsimsRelations.addonId))
      .where(eq(addonsFlightsimsRelations.flightsimId, id))
      .orderBy(asc(displayName), asc(addons.id)),
    selectPicturedAirports(eq(pictures.flightsimId, id)).limit(
      MOST_PICTURED_LIMIT,
    ),
    selectPicturedAircraft(eq(pictures.flightsimId, id)).limit(
      MOST_PICTURED_LIMIT,
    ),
  ]);

  return { ...flightsim, addons: addonRows, topAirports, topAircraft };
}

export type FlightsimDetails = NonNullable<
  Awaited<ReturnType<typeof selectFlightsimDetails>>
>;

// Everything the airframe page shows, read from the published pictures of the
// registration. Titled by its most common spelling.
export async function selectAirframeDetails(registration: string) {
  const published = and(
    showsAirframe(registration),
    eq(pictures.status, 'accepted'),
  );

  const [[airframe], airlineRows, aircraftRows, addonRows, typeRows] =
    await Promise.all([
      db
        .select({
          registration: sql<
            string | null
          >`MODE() WITHIN GROUP (ORDER BY UPPER(TRIM(${pictures.aircraftRegistration})))`,
          pictureCount: count(),
        })
        .from(pictures)
        .where(published),
      db
        .select({
          id: airlines.id,
          name: airlines.name,
          pictureCount: count(),
        })
        .from(pictures)
        .innerJoin(airlines, eq(airlines.id, pictures.airlineId))
        .where(published)
        .groupBy(airlines.id)
        .orderBy(desc(count()), asc(airlines.id)),
      selectPicturedAircraft(showsAirframe(registration)),
      db
        .select({
          id: addons.id,
          name: displayName,
          pictureCount: sql<number>`COUNT(DISTINCT ${pictures.id})::int`,
        })
        .from(pictures)
        .innerJoin(
          addonsPicturesRelations,
          eq(addonsPicturesRelations.pictureId, pictures.id),
        )
        .innerJoin(addons, eq(addons.id, addonsPicturesRelations.addonId))
        .where(published)
        .groupBy(addons.id)
        .orderBy(sql`COUNT(DISTINCT ${pictures.id}) DESC`, asc(addons.id)),
      db
        .selectDistinct({ designator: aircraftTypes.designator })
        .from(pictures)
        .innerJoin(
          addonAircraftTypes,
          eq(addonAircraftTypes.addonId, pictures.aircraftAddonId),
        )
        .innerJoin(
          aircraftTypes,
          eq(aircraftTypes.id, addonAircraftTypes.aircraftTypeId),
        )
        .where(published)
        .orderBy(asc(aircraftTypes.designator)),
    ]);
  if (!airframe?.registration) return null;

  return {
    registration: airframe.registration,
    pictureCount: airframe.pictureCount,
    airlines: airlineRows,
    aircraft: aircraftRows,
    addons: addonRows,
    designators: typeRows.map(({ designator }) => designator),
  };
}

// The key is the registration in letters and digits only.
export type AirframeDetails = NonNullable<
  Awaited<ReturnType<typeof selectAirframeDetails>>
> & { key: string };

// Everything the country page shows. Airports are the ones with published
// pictures or addons, as a country can have thousands.
export async function selectCountryDetails(country: string) {
  const airportsWithAddons = db
    .selectDistinct({ id: airports.id, name: airportLabel })
    .from(addonsAirportsRelations)
    .innerJoin(airports, eq(airports.id, addonsAirportsRelations.airportId))
    .where(eq(airports.isoCountry, country));

  const [airlineRows, picturedAirports, addonAirports, addonRows] =
    await Promise.all([
      db
        .select({
          id: airlines.id,
          name: airlines.name,
          ceasedYear: airlines.ceasedYear,
        })
        .from(airlines)
        .where(eq(airlines.country, country))
        .orderBy(asc(airlines.name), asc(airlines.id)),
      selectPicturedAirports(eq(airports.isoCountry, country)),
      airportsWithAddons.orderBy(asc(airportLabel)),
      selectListedAddons(
        inArray(
          addons.id,
          db
            .select({ id: addonsAirportsRelations.addonId })
            .from(addonsAirportsRelations)
            .innerJoin(
              airports,
              eq(airports.id, addonsAirportsRelations.airportId),
            )
            .where(eq(airports.isoCountry, country)),
        ),
      ),
    ]);

  return {
    airlines: airlineRows,
    picturedAirports,
    addonAirports,
    addons: addonRows,
  };
}

export type CountryDetails = Awaited<
  ReturnType<typeof selectCountryDetails>
> & { code: string; name: string };

// Accepted pictures per value of a pictures column.
const pictureCountsBy = (
  column: typeof pictures.airlineId | typeof pictures.flightsimId,
) =>
  db
    .select({ id: column, pictureCount: sql<number>`COUNT(*)::int`.as('n') })
    .from(pictures)
    .where(eq(pictures.status, 'accepted'))
    .groupBy(column);

// Whole catalog listings of the data pages.
export async function selectAirlineIndex() {
  const counts = pictureCountsBy(pictures.airlineId).as('counts');
  return await db
    .select({
      id: airlines.id,
      name: airlines.name,
      type: airlines.type,
      country: airlines.country,
      ceasedYear: airlines.ceasedYear,
      iataCodes: currentAirlineIataCodes(airlines.id),
      designators: currentAirlineDesignators(airlines.id),
      pictureCount: sql<number>`COALESCE(${counts.pictureCount}, 0)`,
    })
    .from(airlines)
    .leftJoin(counts, eq(counts.id, airlines.id))
    .orderBy(asc(airlines.name), asc(airlines.id));
}

export type AirlineIndexRow = Awaited<
  ReturnType<typeof selectAirlineIndex>
>[number];

export async function selectAddonIndex() {
  // Pictures showing an addon, as their aircraft or as an addon
  const shown = db
    .select({ addonId: pictures.aircraftAddonId, pictureId: pictures.id })
    .from(pictures)
    .where(eq(pictures.status, 'accepted'))
    .union(
      db
        .select({
          addonId: addonsPicturesRelations.addonId,
          pictureId: addonsPicturesRelations.pictureId,
        })
        .from(addonsPicturesRelations)
        .innerJoin(
          pictures,
          and(
            eq(pictures.id, addonsPicturesRelations.pictureId),
            eq(pictures.status, 'accepted'),
          ),
        ),
    )
    .as('shown');
  const counts = db
    .select({
      addonId: shown.addonId,
      pictureCount: sql<number>`COUNT(*)::int`.as('picture_count'),
    })
    .from(shown)
    .groupBy(shown.addonId)
    .as('counts');
  return await db
    .select({
      id: addons.id,
      name: displayName,
      types: addons.types,
      pricing: addons.pricing,
      pictureCount: sql<number>`COALESCE(${counts.pictureCount}, 0)`,
    })
    .from(addons)
    .leftJoin(counts, eq(counts.addonId, addons.id))
    .orderBy(asc(displayName), asc(addons.id));
}

// Links between addons and the entries they are grouped by on the data pages.
// The addon is null for an entry without any.
export async function selectAddonFlightsimLinks() {
  return await db
    .select({
      addonId: addonsFlightsimsRelations.addonId,
      flightsimId: flightsims.id,
      name: flightsims.name,
      shortName: flightsims.shortName,
      compatibility: addonsFlightsimsRelations.compatibility,
      includedWithSim: addonsFlightsimsRelations.includedWithSim,
    })
    .from(addonsFlightsimsRelations)
    .innerJoin(
      flightsims,
      eq(flightsims.id, addonsFlightsimsRelations.flightsimId),
    )
    .orderBy(asc(flightsims.name), asc(flightsims.id));
}

// Developers without addons, such as sim makers, are included.
export async function selectAddonDeveloperLinks() {
  return await db
    .select({
      addonId: addonDevelopers.addonId,
      developerId: developers.id,
      name: developers.name,
      type: developers.type,
      role: addonDevelopers.role,
    })
    .from(developers)
    .leftJoin(addonDevelopers, eq(addonDevelopers.developerId, developers.id))
    .orderBy(
      asc(developers.name),
      asc(developers.id),
      asc(addonDevelopers.role),
    );
}

// Empty groups included.
export async function selectAddonGroupLinks() {
  return await db
    .select({
      addonId: addonGroupsAddonsRelations.addonId,
      groupId: addonGroups.id,
      name: addonGroups.name,
      kind: addonGroups.kind,
    })
    .from(addonGroups)
    .leftJoin(
      addonGroupsAddonsRelations,
      eq(addonGroupsAddonsRelations.addonGroupId, addonGroups.id),
    )
    .orderBy(asc(addonGroups.name), asc(addonGroups.id));
}

// Aircraft types are listed under the manufacturer of most of their models, as
// many also name license builders and successors. Special designators have no
// models.
export async function selectAddonAircraftTypeLinks() {
  const ranked = db
    .select({
      aircraftTypeId: aircraftTypeModels.aircraftTypeId,
      manufacturer: aircraftManufacturers.name,
      models: sql<
        string[]
      >`JSONB_AGG(${aircraftTypeModels.model} ORDER BY ${aircraftTypeModels.id})`.as(
        'models',
      ),
      rank: sql<number>`ROW_NUMBER() OVER (
        PARTITION BY ${aircraftTypeModels.aircraftTypeId}
        ORDER BY COUNT(*) DESC, MIN(${aircraftTypeModels.id})
      )`.as('rank'),
    })
    .from(aircraftTypeModels)
    .innerJoin(
      aircraftManufacturers,
      eq(aircraftManufacturers.id, aircraftTypeModels.aircraftManufacturerId),
    )
    .groupBy(aircraftTypeModels.aircraftTypeId, aircraftManufacturers.name)
    .as('ranked');
  return await db
    .select({
      addonId: addonAircraftTypes.addonId,
      designator: aircraftTypes.designator,
      manufacturer: ranked.manufacturer,
      models: ranked.models,
    })
    .from(addonAircraftTypes)
    .innerJoin(
      aircraftTypes,
      eq(aircraftTypes.id, addonAircraftTypes.aircraftTypeId),
    )
    .leftJoin(
      ranked,
      and(eq(ranked.aircraftTypeId, aircraftTypes.id), eq(ranked.rank, 1)),
    )
    .orderBy(asc(ranked.manufacturer), asc(aircraftTypes.designator));
}

// Distinct, as airport links aren't unique.
export async function selectAddonAirportLinks() {
  return await db
    .selectDistinct({
      addonId: addonsAirportsRelations.addonId,
      airportId: airports.id,
      code: sql<string>`COALESCE(${airports.gpsCode}, ${airports.ident})`.as(
        'code',
      ),
      name: airports.name,
      country: airports.isoCountry,
    })
    .from(addonsAirportsRelations)
    .innerJoin(airports, eq(airports.id, addonsAirportsRelations.airportId))
    .orderBy(asc(sql`code`), asc(airports.id));
}

export async function selectFlightsimIndex() {
  const counts = pictureCountsBy(pictures.flightsimId).as('counts');
  return await db
    .select({
      id: flightsims.id,
      shortName: flightsims.shortName,
      name: flightsims.name,
      developerId: developers.id,
      developerName: developers.name,
      addonCount: sql<number>`(
        SELECT COUNT(*)::int FROM ${addonsFlightsimsRelations}
        WHERE ${addonsFlightsimsRelations.flightsimId} = ${flightsims.id}
      )`,
      pictureCount: sql<number>`COALESCE(${counts.pictureCount}, 0)`,
    })
    .from(flightsims)
    .innerJoin(developers, eq(developers.id, flightsims.developerId))
    .leftJoin(counts, eq(counts.id, flightsims.id))
    .orderBy(asc(flightsims.name), asc(flightsims.id));
}

// Registrations on enough published pictures to have a page, by their letters
// and digits.
const selectAirframes = (minPictures: number, condition?: SQL) => {
  const key = normalizedRegistration(pictures.aircraftRegistration);
  return db
    .select({
      key: sql<string>`${key}`.as('key'),
      registration:
        sql<string>`MODE() WITHIN GROUP (ORDER BY UPPER(TRIM(${pictures.aircraftRegistration})))`.as(
          'registration',
        ),
      pictureCount: sql<number>`COUNT(*)::int`.as('picture_count'),
    })
    .from(pictures)
    .where(and(eq(pictures.status, 'accepted'), sql`${key} <> ''`, condition))
    .groupBy(key)
    .having(sql`COUNT(*) >= ${minPictures}`);
};

// Counts of the countries with airlines, airport addons or pictures taken there.
export async function selectCountryIndex() {
  const [airlineRows, addonRows, pictureRows] = await Promise.all([
    db
      .select({ code: airlines.country, count: count() })
      .from(airlines)
      .groupBy(airlines.country),
    db
      .select({
        code: airports.isoCountry,
        count: countDistinct(addonsAirportsRelations.addonId),
      })
      .from(addonsAirportsRelations)
      .innerJoin(airports, eq(airports.id, addonsAirportsRelations.airportId))
      .groupBy(airports.isoCountry),
    db
      .select({ code: airports.isoCountry, count: count() })
      .from(pictures)
      .innerJoin(airports, eq(airports.id, pictures.locationAirportId))
      .where(eq(pictures.status, 'accepted'))
      .groupBy(airports.isoCountry),
  ]);
  return { airlineRows, addonRows, pictureRows };
}

// Search results of the find page. Airports with the code typed come first,
// then names and cities starting with it, larger airports first.
export async function findAirports(q: string, limit: number) {
  const code = q.trim().toUpperCase();
  return await db
    .select({
      id: airports.id,
      code: sql<string>`${airports.gpsCode}`,
      iataCode: airports.iataCode,
      name: airports.name,
      type: airports.type,
      municipality: airports.municipality,
      country: airports.isoCountry,
    })
    .from(airports)
    .where(
      and(
        isPickableAirport,
        matchesEveryWord(q, (word) =>
          or(
            matchesUnaccented(airports.name, `%${word}%`),
            matchesUnaccented(airports.municipality, `%${word}%`),
            eq(airports.gpsCode, word.toUpperCase()),
            eq(airports.iataCode, word.toUpperCase()),
          ),
        ),
      ),
    )
    .orderBy(
      sql`CASE
        WHEN ${airports.gpsCode} = ${code} THEN 0
        WHEN ${airports.iataCode} = ${code} THEN 1
        WHEN ${or(
          matchesUnaccented(airports.name, `${q}%`),
          matchesUnaccented(airports.municipality, `${q}%`),
        )} THEN 2
        ELSE 3 END`,
      sql`CASE ${airports.type}
        WHEN 'large_airport' THEN 0
        WHEN 'medium_airport' THEN 1
        ELSE 2 END`,
      asc(airports.name),
      asc(airports.id),
    )
    .limit(limit);
}

export type FoundAirport = Awaited<ReturnType<typeof findAirports>>[number];

// Search results of the find page, most pictured first.
export async function findFlightsims(q: string, limit: number) {
  const pictureCount = sql<number>`(
    SELECT COUNT(*)::int FROM ${pictures}
    WHERE ${pictures.status} = 'accepted'
      AND ${pictures.flightsimId} = ${flightsims.id}
  )`;
  return await db
    .select({
      id: flightsims.id,
      shortName: flightsims.shortName,
      name: flightsims.name,
      developerName: developers.name,
      pictureCount,
    })
    .from(flightsims)
    .innerJoin(developers, eq(developers.id, flightsims.developerId))
    .where(
      matchesEveryWord(q, (word) =>
        or(
          ilike(flightsims.name, `%${word}%`),
          ilike(flightsims.shortName, `%${word}%`),
          developerNameLike(`%${word}%`),
        ),
      ),
    )
    .orderBy(desc(pictureCount), asc(flightsims.id))
    .limit(limit);
}

export type FoundFlightsim = Awaited<ReturnType<typeof findFlightsims>>[number];

// Search results of the find page by the letters and digits of a registration,
// the ones starting with them first.
export async function findAirframes(
  key: string,
  minPictures: number,
  limit: number,
) {
  const airframes = selectAirframes(
    minPictures,
    sql`${normalizedRegistration(pictures.aircraftRegistration)} LIKE ${`%${key}%`}`,
  ).as('airframes');
  // Names of the column's entries on the pictures of an airframe
  const picturedNames = (name: AnyColumn, from: SQL) => sql<string[]>`COALESCE((
    SELECT JSONB_AGG(DISTINCT ${name})
    FROM ${pictures}
    ${from}
    WHERE ${normalizedRegistration(pictures.aircraftRegistration)} = ${airframes.key}
      AND ${pictures.status} = 'accepted'
  ), '[]'::jsonb)`;
  return await db
    .select({
      key: airframes.key,
      registration: airframes.registration,
      pictureCount: airframes.pictureCount,
      airlines: picturedNames(
        airlines.name,
        sql`JOIN ${airlines} ON ${airlines.id} = ${pictures.airlineId}`,
      ),
      designators: picturedNames(
        aircraftTypes.designator,
        sql`JOIN ${addonAircraftTypes} ON ${addonAircraftTypes.addonId} = ${pictures.aircraftAddonId}
        JOIN ${aircraftTypes} ON ${aircraftTypes.id} = ${addonAircraftTypes.aircraftTypeId}`,
      ),
    })
    .from(airframes)
    .orderBy(
      sql`STARTS_WITH(${airframes.key}, ${key}) DESC`,
      desc(airframes.pictureCount),
      asc(airframes.key),
    )
    .limit(limit);
}

export type FoundAirframe = Awaited<ReturnType<typeof findAirframes>>[number];

// Airlines of each of the countries that have any.
export async function selectCountryAirlineCounts(codes: string[]) {
  if (codes.length === 0) return [];
  return await db
    .select({ code: airlines.country, airlineCount: count() })
    .from(airlines)
    .where(inArray(airlines.country, codes))
    .groupBy(airlines.country);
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
