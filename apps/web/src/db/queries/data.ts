import 'server-only';

import { and, eq, ilike, or, sql } from 'drizzle-orm';

import { db } from '../index';
import {
  addons,
  addonsAirportsRelations,
  addonsFlightsimsRelations,
  aircraft as aircraftTable,
  aircraftFlightsimsRelations,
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
      gps_code: airports.gpsCode,
    })
    .from(airports)
    .where(
      and(
        or(
          ilike(airports.name, `%${q}%`),
          sql`${airports.gpsCode} = UPPER(${q})`,
        ),
        sql`length(${airports.gpsCode}) = 4`,
      ),
    )
    .orderBy(
      sql`CASE WHEN ${q} <> '' THEN CASE WHEN ${airports.gpsCode} = UPPER(${q}) THEN 1 ELSE 2 END ELSE NULL END`,
      airports.name,
    )
    .limit(15);
}

export async function selectAirportById(id: number) {
  const result = await db
    .select({
      id: airports.id,
      name: airports.name,
      gps_code: airports.gpsCode,
    })
    .from(airports)
    .where(eq(airports.id, id))
    .limit(1);
  return result[0] ?? null;
}

export async function selectAirportCoordsById(id: number) {
  const result = await db
    .select({
      latitude_deg: airports.latitudeDeg,
      longitude_deg: airports.longitudeDeg,
    })
    .from(airports)
    .where(eq(airports.id, id))
    .limit(1);
  return result[0] ?? null;
}

export async function searchAirlines(q: string) {
  return await db
    .select({ id: airlines.id, name: airlines.name })
    .from(airlines)
    .where(
      or(
        ilike(airlines.name, `%${q}%`),
        ilike(airlines.icao, `%${q}%`),
        ilike(airlines.iata, `%${q}%`),
      ),
    )
    .limit(15);
}

export async function selectAirlineById(id: number) {
  const result = await db
    .select({
      id: airlines.id,
      name: airlines.name,
      icao: airlines.icao,
      iata: airlines.iata,
      callsign: airlines.callsign,
    })
    .from(airlines)
    .where(eq(airlines.id, id))
    .limit(1);
  return result[0] ?? null;
}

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

export async function selectAircraftById(id: number) {
  const result = await db
    .select({
      id: aircraftTable.id,
      name: aircraftTable.name,
      code: aircraftTable.code,
    })
    .from(aircraftTable)
    .where(eq(aircraftTable.id, id))
    .limit(1);
  return result[0] ?? null;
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

export async function selectAddonById(id: number) {
  const result = await db
    .select({ id: addons.id, name: addons.name })
    .from(addons)
    .where(eq(addons.id, id))
    .limit(1);
  return result[0] ?? null;
}

export async function searchFlightsims(q: string) {
  return await db
    .select({
      id: flightsims.id,
      name: flightsims.name,
      picture_count: sql<number>`COUNT(${pictures.id})`,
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

export async function selectFlightsimById(id: number) {
  const result = await db
    .select({ id: flightsims.id, name: flightsims.name })
    .from(flightsims)
    .where(eq(flightsims.id, id))
    .limit(1);
  return result[0] ?? null;
}
