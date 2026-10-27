import 'server-only';

import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  ilike,
  or,
  sql,
  type AnyColumn,
} from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';

import { db } from '../index';
import {
  addons,
  addonsAirportsRelations,
  addonsFlightsimsRelations,
  aircraft as aircraftTable,
  aircraftFlightsimsRelations,
  airlineDesignators,
  airlineIataCodes,
  airlineNames,
  airlineRelations,
  airlines,
  airports,
  flightsims,
  pictures,
} from '../schema';

export async function searchAirports(q: string) {
  return await db
    .select({
      id: airports.id,
      name: airports.name,
      gpsCode: airports.gpsCode,
      type: airports.type,
    })
    .from(airports)
    .where(
      and(
        or(
          ilike(airports.name, `%${q}%`),
          sql`${airports.gpsCode} = UPPER(${q})`,
          sql`${airports.ident} = UPPER(${q})`,
        ),
        // Real airports carry a 4 letter ICAO; DCS carriers use short pennant codes
        or(sql`length(${airports.gpsCode}) = 4`, eq(airports.type, 'carrier')),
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

// Accent-insensitive, so "turk hava yollari" finds Türk Hava Yolları.
const matchesUnaccented = (column: AnyColumn, pattern: string) =>
  sql`unaccent(${column}) ILIKE unaccent(${pattern})`;

// Matches brand and legal names and any current or former IATA code, ICAO
// code, callsign or alternative name.
const airlineMatches = (q: string) => {
  const pattern = `%${q}%`;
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

export async function searchAirlines(q: string) {
  return await db
    .select({
      id: airlines.id,
      name: airlines.name,
      iataCodes: currentAirlineIataCodes(airlines.id),
      designators: currentAirlineDesignators(airlines.id),
    })
    .from(airlines)
    .where(airlineMatches(q))
    .limit(15);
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

export async function searchAircraft(q: string, flightsimId: number) {
  return await db
    .select({ id: aircraftTable.id, name: aircraftTable.name })
    .from(aircraftTable)
    .innerJoin(
      aircraftFlightsimsRelations,
      eq(aircraftFlightsimsRelations.aircraftId, aircraftTable.id),
    )
    .where(
      and(
        or(
          ilike(aircraftTable.name, `%${q}%`),
          ilike(aircraftTable.code, `%${q}%`),
        ),
        eq(aircraftFlightsimsRelations.flightsimId, flightsimId),
      ),
    )
    .limit(15);
}

export async function searchAddons(q: string, flightsimId: number) {
  return await db
    .selectDistinct({ id: addons.id, name: addons.name })
    .from(addons)
    .innerJoin(
      addonsFlightsimsRelations,
      eq(addonsFlightsimsRelations.addonId, addons.id),
    )
    .leftJoin(
      addonsAirportsRelations,
      eq(addonsAirportsRelations.addonId, addons.id),
    )
    .leftJoin(airports, eq(addonsAirportsRelations.airportId, airports.id))
    .where(
      and(
        or(ilike(addons.name, `%${q}%`), ilike(airports.gpsCode, `%${q}%`)),
        eq(addonsFlightsimsRelations.flightsimId, flightsimId),
      ),
    )
    .limit(15);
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

/*
 * Public totals for the support page. Addons and aircraft are counted
 * together, as both are addons from the community's point of view.
 */
export async function selectSiteTotals() {
  const [[pictureRow], [addonRow], [aircraftRow], [airlineRow]] =
    await Promise.all([
      db
        .select({ count: count() })
        .from(pictures)
        .where(eq(pictures.status, 'accepted')),
      db.select({ count: count() }).from(addons),
      db.select({ count: count() }).from(aircraftTable),
      db.select({ count: count() }).from(airlines),
    ]);
  return {
    pictures: pictureRow?.count ?? 0,
    addons: (addonRow?.count ?? 0) + (aircraftRow?.count ?? 0),
    airlines: airlineRow?.count ?? 0,
  };
}
