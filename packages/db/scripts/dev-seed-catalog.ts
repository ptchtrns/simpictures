// Reference data for dev-seed.ts from data/seed/catalog.json: flightsims,
// aircraft, addons, airlines and the developers and manufacturers behind them.
// Rows are matched by natural key (name, short name, ICAO) and only inserted
// when missing, so rows created by hand locally are reused and re-runs add
// nothing.
import { readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  and,
  eq,
  inArray,
  isNull,
  type InferInsertModel,
  type SQL,
} from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import type { createDb } from '../src/index';
import {
  addons,
  addonsAirportsRelations,
  addonsFlightsimsRelations,
  aircraft,
  aircraftFlightsimsRelations,
  aircraftManufacturers,
  airlineDesignators,
  airlineIataCodes,
  airlineTypeEnum,
  airlines,
  airports,
  developers,
  flightsims,
} from '../src/schema';

export type Tx = Parameters<
  Parameters<ReturnType<typeof createDb>['transaction']>[0]
>[0];

const CATALOG_JSON = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  'data',
  'seed',
  'catalog.json',
);

// Addons with airports are scenery. Flightsims are referenced by short name,
// developers and manufacturers by name, airports by ident. Manufacturers use
// FAA common names so rows imported by 06-aircraft-types-upsert.ts are reused.
export type CatalogData = {
  developers: string[];
  manufacturers: string[];
  flightsims: { shortName: string; name: string; developer: string }[];
  aircraft: {
    name: string;
    code: string;
    developer: string;
    manufacturer: string;
    flightsims: string[];
  }[];
  addons: {
    name: string;
    developer: string;
    flightsims: string[];
    airports: string[];
  }[];
  // icao and callsign form the primary designator, designators lists the
  // others. Airlines are referenced by primary ICAO code.
  airlines: {
    icao: string;
    iata: string | null;
    callsign: string;
    name: string;
    legalName?: string;
    country?: string;
    type?: (typeof airlineTypeEnum.enumValues)[number];
    parent?: string;
    designators?: { icao: string; callsign: string; note?: string }[];
  }[];
};

export function loadCatalog(): CatalogData {
  return JSON.parse(readFileSync(CATALOG_JSON, 'utf8')) as CatalogData;
}

// Aircraft share names across developers, so they are keyed by both.
export const aircraftKey = (name: string, developer: string) =>
  `${name} (${developer})`;

export type Catalog = {
  flightsimIds: Map<string, number>;
  aircraftIds: Map<string, number>;
  addonIds: Map<string, number>;
  airlineIds: Map<string, number>;
};

async function ensureRow<T extends PgTable & { id: PgColumn }>(
  tx: Tx,
  table: T,
  match: SQL | undefined,
  values: InferInsertModel<T>,
): Promise<number> {
  const [found] = await tx
    .select({ id: table.id })
    .from(table as PgTable)
    .where(match)
    .limit(1);
  if (found) return found.id as number;
  // Callers are type-checked through T, drizzle cannot resolve it generically.
  const [created] = await tx
    .insert(table as PgTable)
    .values(values as InferInsertModel<PgTable>)
    .returning({ id: table.id });
  return created.id as number;
}

export async function seedCatalog(tx: Tx, data: CatalogData): Promise<Catalog> {
  const developerIds = new Map<string, number>();
  for (const name of data.developers) {
    developerIds.set(
      name,
      await ensureRow(tx, developers, eq(developers.name, name), {
        name,
        addedBy: 'seed',
      }),
    );
  }

  const manufacturerIds = new Map<string, number>();
  for (const name of data.manufacturers) {
    manufacturerIds.set(
      name,
      await ensureRow(
        tx,
        aircraftManufacturers,
        eq(aircraftManufacturers.name, name),
        { name },
      ),
    );
  }

  const flightsimIds = new Map<string, number>();
  for (const sim of data.flightsims) {
    flightsimIds.set(
      sim.shortName,
      await ensureRow(tx, flightsims, eq(flightsims.shortName, sim.shortName), {
        shortName: sim.shortName,
        name: sim.name,
        developerId: developerIds.get(sim.developer)!,
      }),
    );
  }

  const airportIdByIdent = new Map(
    (
      await tx
        .select({ id: airports.id, ident: airports.ident })
        .from(airports)
        .where(
          inArray(
            airports.ident,
            data.addons.flatMap(({ airports }) => airports),
          ),
        )
    ).map(({ id, ident }) => [ident, id]),
  );

  const aircraftIds = new Map<string, number>();
  for (const entry of data.aircraft) {
    const developerId = developerIds.get(entry.developer)!;
    const id = await ensureRow(
      tx,
      aircraft,
      and(eq(aircraft.name, entry.name), eq(aircraft.developerId, developerId)),
      {
        name: entry.name,
        code: entry.code,
        developerId,
        aircraftManufacturerId: manufacturerIds.get(entry.manufacturer),
        addedBy: 'seed',
      },
    );
    const simIds = entry.flightsims.map((sim) => flightsimIds.get(sim)!);
    for (const flightsimId of simIds) {
      await ensureRow(
        tx,
        aircraftFlightsimsRelations,
        and(
          eq(aircraftFlightsimsRelations.aircraftId, id),
          eq(aircraftFlightsimsRelations.flightsimId, flightsimId),
        ),
        { aircraftId: id, flightsimId },
      );
    }
    aircraftIds.set(aircraftKey(entry.name, entry.developer), id);
  }

  const addonIds = new Map<string, number>();
  for (const entry of data.addons) {
    const developerId = developerIds.get(entry.developer)!;
    const id = await ensureRow(
      tx,
      addons,
      and(eq(addons.name, entry.name), eq(addons.developerId, developerId)),
      { name: entry.name, developerId, addedBy: 'seed' },
    );
    const simIds = entry.flightsims.map((sim) => flightsimIds.get(sim)!);
    for (const flightsimId of simIds) {
      await ensureRow(
        tx,
        addonsFlightsimsRelations,
        and(
          eq(addonsFlightsimsRelations.addonId, id),
          eq(addonsFlightsimsRelations.flightsimId, flightsimId),
        ),
        { addonId: id, flightsimId },
      );
    }
    // Airports are only present after the airports:* scripts have run.
    const airportIds = entry.airports
      .map((ident) => airportIdByIdent.get(ident))
      .filter((airportId) => airportId !== undefined);
    for (const airportId of airportIds) {
      await ensureRow(
        tx,
        addonsAirportsRelations,
        and(
          eq(addonsAirportsRelations.addonId, id),
          eq(addonsAirportsRelations.airportId, airportId),
        ),
        { addonId: id, airportId },
      );
    }
    addonIds.set(entry.name, id);
  }

  const airlineIds = new Map<string, number>();
  for (const airline of data.airlines) {
    const id = await ensureRow(
      tx,
      airlines,
      inArray(
        airlines.id,
        tx
          .select({ id: airlineDesignators.airlineId })
          .from(airlineDesignators)
          .where(eq(airlineDesignators.icao, airline.icao)),
      ),
      {
        name: airline.name,
        legalName: airline.legalName,
        country: airline.country,
        type: airline.type,
        addedBy: 'seed',
      },
    );
    const designators = [
      { icao: airline.icao, callsign: airline.callsign, isPrimary: true },
      ...(airline.designators ?? []),
    ];
    for (const designator of designators) {
      await ensureRow(
        tx,
        airlineDesignators,
        and(
          eq(airlineDesignators.airlineId, id),
          eq(airlineDesignators.icao, designator.icao),
        ),
        { airlineId: id, ...designator },
      );
    }
    if (airline.iata) {
      await ensureRow(
        tx,
        airlineIataCodes,
        and(
          eq(airlineIataCodes.airlineId, id),
          eq(airlineIataCodes.iata, airline.iata),
        ),
        { airlineId: id, iata: airline.iata, isPrimary: true },
      );
    }
    airlineIds.set(airline.icao, id);
  }
  // Parents may come later in the file, so they are linked once all exist.
  for (const airline of data.airlines) {
    if (!airline.parent) continue;
    await tx
      .update(airlines)
      .set({ parentId: airlineIds.get(airline.parent)! })
      .where(
        and(
          eq(airlines.id, airlineIds.get(airline.icao)!),
          isNull(airlines.parentId),
        ),
      );
  }

  console.log(
    `Catalog: ${data.flightsims.length} flightsims, ${data.aircraft.length} aircraft, ${data.addons.length} addons, ${data.airlines.length} airlines.`,
  );

  return { flightsimIds, aircraftIds, addonIds, airlineIds };
}
