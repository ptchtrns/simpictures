import 'server-only';

import {
  and,
  asc,
  count,
  eq,
  exists,
  ilike,
  inArray,
  ne,
  or,
  sql,
  type AnyColumn,
} from 'drizzle-orm';

import type {
  AddonGroupInput,
  AddonInput,
  AirlineInput,
  DeveloperInput,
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

export async function developerExists(id: number) {
  const [row] = await db
    .select({ id: developers.id })
    .from(developers)
    .where(eq(developers.id, id))
    .limit(1);
  return !!row;
}

// excludeId leaves out the developer being edited.
export async function developerNameExists(name: string, excludeId?: number) {
  const [row] = await db
    .select({ id: developers.id })
    .from(developers)
    .where(
      and(
        sameName(developers.name, name),
        excludeId !== undefined ? ne(developers.id, excludeId) : undefined,
      ),
    )
    .limit(1);
  return !!row;
}

const countByIds =
  (table: typeof flightsims | typeof airports | typeof developers) =>
  async (ids: number[]) => {
    if (ids.length === 0) return 0;
    const [row] = await db
      .select({ count: count() })
      .from(table)
      .where(inArray(table.id, ids));
    return row?.count ?? 0;
  };

export const countFlightsimsByIds = countByIds(flightsims);
export const countAirportsByIds = countByIds(airports);
export const countDevelopersByIds = countByIds(developers);

export async function countAddonsByIds(ids: number[]) {
  if (ids.length === 0) return 0;
  const [row] = await db
    .select({ count: count() })
    .from(addons)
    .where(inArray(addons.id, ids));
  return row?.count ?? 0;
}

export async function countAddonGroupsByIds(ids: number[]) {
  if (ids.length === 0) return 0;
  const [row] = await db
    .select({ count: count() })
    .from(addonGroups)
    .where(inArray(addonGroups.id, ids));
  return row?.count ?? 0;
}

export async function countAircraftTypesByIds(ids: number[]) {
  if (ids.length === 0) return 0;
  const [row] = await db
    .select({ count: count() })
    .from(aircraftTypes)
    .where(inArray(aircraftTypes.id, ids));
  return row?.count ?? 0;
}

export async function addonExists(id: number) {
  const [row] = await db
    .select({ id: addons.id })
    .from(addons)
    .where(eq(addons.id, id))
    .limit(1);
  return !!row;
}

export async function addonGroupExists(id: number) {
  const [row] = await db
    .select({ id: addonGroups.id })
    .from(addonGroups)
    .where(eq(addonGroups.id, id))
    .limit(1);
  return !!row;
}

// Aircraft types for the find page and addon form, by designator first, then
// manufacturer and model name.
// For picture filters only types of aircraft on published pictures, so a
// suggestion never leads to an empty list.
export async function searchAircraftTypes(
  q: string,
  {
    onPublishedPictures = false,
    limit = 15,
  }: { onPublishedPictures?: boolean; limit?: number } = {},
) {
  const designator = q.trim().toUpperCase();
  return await db
    .select({
      id: aircraftTypes.id,
      designator: aircraftTypes.designator,
      class: aircraftTypes.class,
      withdrawnAt: aircraftTypes.withdrawnAt,
      models: sql<string[]>`COALESCE((
        SELECT JSONB_AGG(${aircraftManufacturers.name} || ' ' || ${aircraftTypeModels.model}
          ORDER BY ${aircraftTypeModels.id})
        FROM ${aircraftTypeModels}
        JOIN ${aircraftManufacturers}
          ON ${aircraftManufacturers.id} = ${aircraftTypeModels.aircraftManufacturerId}
        WHERE ${aircraftTypeModels.aircraftTypeId} = ${aircraftTypes.id}
      ), '[]'::jsonb)`,
    })
    .from(aircraftTypes)
    .where(
      and(
        onPublishedPictures
          ? exists(
              db
                .select({ id: addonAircraftTypes.id })
                .from(addonAircraftTypes)
                .innerJoin(
                  pictures,
                  eq(pictures.aircraftAddonId, addonAircraftTypes.addonId),
                )
                .where(
                  and(
                    eq(addonAircraftTypes.aircraftTypeId, aircraftTypes.id),
                    eq(pictures.status, 'accepted'),
                  ),
                ),
            )
          : undefined,
        or(
          ilike(aircraftTypes.designator, `${designator}%`),
          exists(
            db
              .select({ id: aircraftTypeModels.id })
              .from(aircraftTypeModels)
              .innerJoin(
                aircraftManufacturers,
                eq(
                  aircraftManufacturers.id,
                  aircraftTypeModels.aircraftManufacturerId,
                ),
              )
              .where(
                and(
                  eq(aircraftTypeModels.aircraftTypeId, aircraftTypes.id),
                  ilike(
                    sql`${aircraftManufacturers.name} || ' ' || ${aircraftTypeModels.model}`,
                    `%${q}%`,
                  ),
                ),
              ),
          ),
        ),
      ),
    )
    .orderBy(
      sql`${aircraftTypes.designator} = ${designator} DESC`,
      sql`STARTS_WITH(${aircraftTypes.designator}, ${designator}) DESC`,
      sql`${aircraftTypes.withdrawnAt} IS NOT NULL`,
      asc(aircraftTypes.designator),
    )
    .limit(limit);
}

export type FoundAircraftType = Awaited<
  ReturnType<typeof searchAircraftTypes>
>[number];

export async function searchAddonGroups(q: string) {
  return await db
    .select({
      id: addonGroups.id,
      name: addonGroups.name,
      kind: addonGroups.kind,
    })
    .from(addonGroups)
    .where(ilike(addonGroups.name, `%${q}%`))
    .orderBy(asc(addonGroups.name))
    .limit(15);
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

// Addons with the same name and any of the main developers, ignoring case.
// excludeId leaves out the addon being edited.
export async function addonNameTaken(
  name: string,
  mainDeveloperIds: number[],
  excludeId?: number,
) {
  const [row] = await db
    .select({ id: addons.id })
    .from(addons)
    .innerJoin(addonDevelopers, eq(addonDevelopers.addonId, addons.id))
    .where(
      and(
        sameName(addons.name, name),
        eq(addonDevelopers.role, 'main'),
        inArray(addonDevelopers.developerId, mainDeveloperIds),
        excludeId !== undefined ? ne(addons.id, excludeId) : undefined,
      ),
    )
    .limit(1);
  return !!row;
}

export async function addonGroupNameExists(name: string, excludeId?: number) {
  const [row] = await db
    .select({ id: addonGroups.id })
    .from(addonGroups)
    .where(
      and(
        sameName(addonGroups.name, name),
        excludeId !== undefined ? ne(addonGroups.id, excludeId) : undefined,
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

type DeveloperRows = Pick<DeveloperInput, 'names' | 'links'>;
type DeveloperValues = Omit<DeveloperInput, keyof DeveloperRows>;

async function insertDeveloperRows(
  tx: Transaction,
  developerId: number,
  rows: DeveloperRows,
) {
  if (rows.names.length > 0) {
    await tx
      .insert(developerNames)
      .values(rows.names.map((n) => ({ ...n, developerId })));
  }
  if (rows.links.length > 0) {
    await tx
      .insert(developerLinks)
      .values(rows.links.map((link) => ({ ...link, developerId })));
  }
}

export async function insertDeveloper(
  values: DeveloperValues & { addedBy: string },
  rows: DeveloperRows,
) {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(developers)
      .values(values)
      .returning({ id: developers.id, name: developers.name });
    await insertDeveloperRows(tx, row.id, rows);
    return row;
  });
}

export async function updateDeveloper(
  id: number,
  values: DeveloperValues,
  rows: DeveloperRows,
) {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .update(developers)
      .set(values)
      .where(eq(developers.id, id))
      .returning({ id: developers.id, name: developers.name });
    await tx.delete(developerNames).where(eq(developerNames.developerId, id));
    await tx.delete(developerLinks).where(eq(developerLinks.developerId, id));
    await insertDeveloperRows(tx, id, rows);
    return row;
  });
}

type AddonRows = Pick<
  AddonInput,
  | 'developers'
  | 'flightsims'
  | 'aircraftTypeIds'
  | 'airportIds'
  | 'relations'
  | 'groupIds'
  | 'links'
>;
type AddonValues = Omit<AddonInput, keyof AddonRows>;

async function insertAddonRows(
  tx: Transaction,
  addonId: number,
  rows: AddonRows,
) {
  await tx
    .insert(addonDevelopers)
    .values(rows.developers.map((d) => ({ ...d, addonId })));
  await tx
    .insert(addonsFlightsimsRelations)
    .values(rows.flightsims.map((f) => ({ ...f, addonId })));
  if (rows.aircraftTypeIds.length > 0) {
    await tx.insert(addonAircraftTypes).values(
      rows.aircraftTypeIds.map((aircraftTypeId) => ({
        addonId,
        aircraftTypeId,
      })),
    );
  }
  if (rows.airportIds.length > 0) {
    await tx
      .insert(addonsAirportsRelations)
      .values(rows.airportIds.map((airportId) => ({ addonId, airportId })));
  }
  if (rows.relations.length > 0) {
    await tx
      .insert(addonRelations)
      .values(rows.relations.map((r) => ({ ...r, addonId })));
  }
  if (rows.groupIds.length > 0) {
    await tx
      .insert(addonGroupsAddonsRelations)
      .values(rows.groupIds.map((addonGroupId) => ({ addonGroupId, addonId })));
  }
  if (rows.links.length > 0) {
    await tx
      .insert(addonLinks)
      .values(rows.links.map((link) => ({ ...link, addonId })));
  }
}

export async function insertAddon(
  values: AddonValues & { addedBy: string },
  rows: AddonRows,
) {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(addons)
      .values(values)
      .returning({ id: addons.id, name: addons.name });
    await insertAddonRows(tx, row.id, rows);
    return row;
  });
}

// Replaces the addon's child rows and the relations it points from.
// Relations pointing to it belong to the other addon and stay.
export async function updateAddon(
  id: number,
  values: AddonValues,
  rows: AddonRows,
) {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .update(addons)
      .set(values)
      .where(eq(addons.id, id))
      .returning({ id: addons.id, name: addons.name });
    await tx.delete(addonDevelopers).where(eq(addonDevelopers.addonId, id));
    await tx
      .delete(addonsFlightsimsRelations)
      .where(eq(addonsFlightsimsRelations.addonId, id));
    await tx
      .delete(addonAircraftTypes)
      .where(eq(addonAircraftTypes.addonId, id));
    await tx
      .delete(addonsAirportsRelations)
      .where(eq(addonsAirportsRelations.addonId, id));
    await tx.delete(addonRelations).where(eq(addonRelations.addonId, id));
    await tx
      .delete(addonGroupsAddonsRelations)
      .where(eq(addonGroupsAddonsRelations.addonId, id));
    await tx.delete(addonLinks).where(eq(addonLinks.addonId, id));
    await insertAddonRows(tx, id, rows);
    return row;
  });
}

type AddonGroupRows = Pick<AddonGroupInput, 'addonIds' | 'links'>;
type AddonGroupValues = Omit<AddonGroupInput, keyof AddonGroupRows>;

async function insertAddonGroupRows(
  tx: Transaction,
  addonGroupId: number,
  rows: AddonGroupRows,
) {
  if (rows.addonIds.length > 0) {
    await tx
      .insert(addonGroupsAddonsRelations)
      .values(rows.addonIds.map((addonId) => ({ addonGroupId, addonId })));
  }
  if (rows.links.length > 0) {
    await tx
      .insert(addonLinks)
      .values(rows.links.map((link) => ({ ...link, addonGroupId })));
  }
}

export async function insertAddonGroup(
  values: AddonGroupValues & { addedBy: string },
  rows: AddonGroupRows,
) {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(addonGroups)
      .values(values)
      .returning({ id: addonGroups.id, name: addonGroups.name });
    await insertAddonGroupRows(tx, row.id, rows);
    return row;
  });
}

// Replaces the group's addons and links.
export async function updateAddonGroup(
  id: number,
  values: AddonGroupValues,
  rows: AddonGroupRows,
) {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .update(addonGroups)
      .set(values)
      .where(eq(addonGroups.id, id))
      .returning({ id: addonGroups.id, name: addonGroups.name });
    await tx
      .delete(addonGroupsAddonsRelations)
      .where(eq(addonGroupsAddonsRelations.addonGroupId, id));
    await tx.delete(addonLinks).where(eq(addonLinks.addonGroupId, id));
    await insertAddonGroupRows(tx, id, rows);
    return row;
  });
}
