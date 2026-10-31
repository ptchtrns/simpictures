import 'server-only';

import {
  and,
  asc,
  count,
  eq,
  ilike,
  inArray,
  ne,
  or,
  sql,
  type AnyColumn,
} from 'drizzle-orm';

import type { AirlineInput } from '@/schemas/catalog.schema';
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
  developers,
  flightsims,
} from '../schema';

/*
 * Writes behind the moderation panel's database pages. Name matches are
 * case-insensitive, so "Fenix" and "fenix" count as the same entry.
 */

const sameName = (column: AnyColumn, name: string) =>
  sql`lower(${column}) = lower(${name})`;

export async function selectFlightsimOptions() {
  return await db
    .select({ id: flightsims.id, name: flightsims.name })
    .from(flightsims)
    .orderBy(asc(flightsims.id));
}

export async function searchDevelopers(q: string) {
  return await db
    .select({ id: developers.id, name: developers.name })
    .from(developers)
    .where(ilike(developers.name, `%${q}%`))
    .orderBy(asc(developers.name))
    .limit(15);
}

export async function developerExists(id: number) {
  const [row] = await db
    .select({ id: developers.id })
    .from(developers)
    .where(eq(developers.id, id))
    .limit(1);
  return !!row;
}

export async function developerNameExists(name: string) {
  const [row] = await db
    .select({ id: developers.id })
    .from(developers)
    .where(sameName(developers.name, name))
    .limit(1);
  return !!row;
}

export async function countFlightsimsByIds(ids: number[]) {
  const [row] = await db
    .select({ count: count() })
    .from(flightsims)
    .where(inArray(flightsims.id, ids));
  return row?.count ?? 0;
}

export async function countAirportsByIds(ids: number[]) {
  if (ids.length === 0) return 0;
  const [row] = await db
    .select({ count: count() })
    .from(airports)
    .where(inArray(airports.id, ids));
  return row?.count ?? 0;
}

export async function countAirlinesByIds(ids: number[]) {
  if (ids.length === 0) return 0;
  const [row] = await db
    .select({ count: count() })
    .from(airlines)
    .where(inArray(airlines.id, ids));
  return row?.count ?? 0;
}

export async function airlineExists(id: number) {
  const [row] = await db
    .select({ id: airlines.id })
    .from(airlines)
    .where(eq(airlines.id, id))
    .limit(1);
  return !!row;
}

// Airlines that held the ICAO code at any time, or go by the name now or
// formerly, ignoring case and accents. Resolves airlines named by the AI.
export async function selectAirlinesByIcaoOrName(
  icao: string | null,
  name: string,
) {
  const sameUnaccented = (column: AnyColumn) =>
    sql`unaccent(lower(${column})) = unaccent(lower(${name}))`;
  const byName = sql<boolean>`(${sameUnaccented(airlines.name)}
    OR ${sameUnaccented(airlines.legalName)}
    OR EXISTS (SELECT 1 FROM ${airlineNames}
      WHERE ${airlineNames.airlineId} = ${airlines.id}
      AND ${sameUnaccented(airlineNames.name)}))`;
  const byIcao = icao
    ? sql<boolean>`EXISTS (SELECT 1 FROM ${airlineDesignators}
      WHERE ${airlineDesignators.airlineId} = ${airlines.id}
      AND ${airlineDesignators.icao} = ${icao})`
    : sql<boolean>`false`;
  return await db
    .select({ id: airlines.id, name: airlines.name, byIcao, byName })
    .from(airlines)
    .where(or(byIcao, byName))
    .orderBy(asc(airlines.id))
    .limit(10);
}

// Parent chain of an airline, nearest first. Stops at a repeated airline, so
// it ends even if the chain already loops.
export async function selectAirlineAncestorIds(id: number) {
  const ancestors: number[] = [];
  let current: number | null = id;
  while (current !== null && !ancestors.includes(current)) {
    const [row] = await db
      .select({ parentId: airlines.parentId })
      .from(airlines)
      .where(eq(airlines.id, current))
      .limit(1);
    current = row?.parentId ?? null;
    if (current !== null) ancestors.push(current);
  }
  return ancestors;
}

// Designators already held by another airline for an overlapping period. The
// airline_designators_icao_excl constraint enforces the same.
export async function selectConflictingDesignators(
  designators: {
    icao: string;
    validFrom: string | null;
    validTo: string | null;
  }[],
  excludeAirlineId?: number,
) {
  if (designators.length === 0) return [];
  return await db
    .select({ icao: airlineDesignators.icao, airlineName: airlines.name })
    .from(airlineDesignators)
    .innerJoin(airlines, eq(airlineDesignators.airlineId, airlines.id))
    .where(
      and(
        excludeAirlineId !== undefined
          ? ne(airlineDesignators.airlineId, excludeAirlineId)
          : undefined,
        or(
          ...designators.map((designator) =>
            and(
              eq(airlineDesignators.icao, designator.icao),
              sql`daterange(${airlineDesignators.validFrom}, ${airlineDesignators.validTo}, '[)')
                && daterange(${designator.validFrom}::date, ${designator.validTo}::date, '[)')`,
            ),
          ),
        ),
      ),
    );
}

export async function addonNameExists(name: string, developerId: number) {
  const [row] = await db
    .select({ id: addons.id })
    .from(addons)
    .where(
      and(sameName(addons.name, name), eq(addons.developerId, developerId)),
    )
    .limit(1);
  return !!row;
}

export async function aircraftNameExists(name: string, developerId: number) {
  const [row] = await db
    .select({ id: aircraftTable.id })
    .from(aircraftTable)
    .where(
      and(
        sameName(aircraftTable.name, name),
        eq(aircraftTable.developerId, developerId),
      ),
    )
    .limit(1);
  return !!row;
}

type AirlineRows = Pick<
  AirlineInput,
  'designators' | 'iataCodes' | 'names' | 'relations'
>;
type AirlineValues = Omit<AirlineInput, keyof AirlineRows>;
type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function insertAirlineRows(
  tx: Transaction,
  airlineId: number,
  rows: AirlineRows,
) {
  if (rows.designators.length > 0) {
    await tx
      .insert(airlineDesignators)
      .values(rows.designators.map((d) => ({ ...d, airlineId })));
  }
  if (rows.iataCodes.length > 0) {
    await tx
      .insert(airlineIataCodes)
      .values(rows.iataCodes.map((c) => ({ ...c, airlineId })));
  }
  if (rows.names.length > 0) {
    await tx
      .insert(airlineNames)
      .values(rows.names.map((n) => ({ ...n, airlineId })));
  }
  if (rows.relations.length > 0) {
    await tx
      .insert(airlineRelations)
      .values(rows.relations.map((r) => ({ ...r, airlineId })));
  }
}

export async function insertAirline(
  values: AirlineValues & { addedBy: string },
  rows: AirlineRows,
) {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(airlines)
      .values(values)
      .returning({ id: airlines.id, name: airlines.name });
    await insertAirlineRows(tx, row.id, rows);
    return row;
  });
}

// Replaces the airline's dated rows and the relations it points from.
// Relations pointing to it belong to the other airline and stay.
export async function updateAirline(
  id: number,
  values: AirlineValues,
  rows: AirlineRows,
) {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .update(airlines)
      .set(values)
      .where(eq(airlines.id, id))
      .returning({ id: airlines.id, name: airlines.name });
    await tx
      .delete(airlineDesignators)
      .where(eq(airlineDesignators.airlineId, id));
    await tx.delete(airlineIataCodes).where(eq(airlineIataCodes.airlineId, id));
    await tx.delete(airlineNames).where(eq(airlineNames.airlineId, id));
    await tx.delete(airlineRelations).where(eq(airlineRelations.airlineId, id));
    await insertAirlineRows(tx, id, rows);
    return row;
  });
}

export async function insertDeveloper(values: {
  name: string;
  addedBy: string;
}) {
  const [row] = await db
    .insert(developers)
    .values(values)
    .returning({ id: developers.id, name: developers.name });
  return row;
}

export async function insertAddon(values: {
  name: string;
  developerId: number;
  addedBy: string;
  flightsimIds: number[];
  airportIds: number[];
}) {
  const { flightsimIds, airportIds, ...addon } = values;
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(addons)
      .values(addon)
      .returning({ id: addons.id, name: addons.name });
    await tx
      .insert(addonsFlightsimsRelations)
      .values(
        flightsimIds.map((flightsimId) => ({ addonId: row.id, flightsimId })),
      );
    if (airportIds.length > 0) {
      await tx
        .insert(addonsAirportsRelations)
        .values(
          airportIds.map((airportId) => ({ addonId: row.id, airportId })),
        );
    }
    return row;
  });
}

export async function insertAircraft(values: {
  name: string;
  code: string;
  developerId: number;
  addedBy: string;
  flightsimIds: number[];
}) {
  const { flightsimIds, ...aircraft } = values;
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(aircraftTable)
      .values(aircraft)
      .returning({ id: aircraftTable.id, name: aircraftTable.name });
    await tx.insert(aircraftFlightsimsRelations).values(
      flightsimIds.map((flightsimId) => ({
        aircraftId: row.id,
        flightsimId,
      })),
    );
    return row;
  });
}
