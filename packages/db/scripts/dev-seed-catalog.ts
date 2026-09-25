// Reference data for dev-seed.ts: flightsims, aircraft, addons, airlines and
// the developers and manufacturers behind them. Rows are matched by natural key
// (name, short name, ICAO) and only inserted when missing, so rows created by
// hand locally are reused and re-runs add nothing.
import { and, eq, inArray, type InferInsertModel, type SQL } from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import type { createDb } from '../src/index';
import {
  addons,
  addonsAirportsRelations,
  addonsFlightsimsRelations,
  aircraft,
  aircraftFlightsimsRelations,
  aircraftManufacturers,
  airlines,
  airports,
  developers,
  flightsims,
} from '../src/schema';

export type Tx = Parameters<
  Parameters<ReturnType<typeof createDb>['transaction']>[0]
>[0];

type SimKey = (typeof FLIGHTSIMS)[number]['shortName'];

const DEVELOPERS = [
  'Microsoft',
  'Laminar Research',
  'Lockheed Martin',
  'Asobo Studio',
  'Fenix Simulations',
  'PMDG',
  'iniBuilds',
  'ToLiss',
  'FlightFactor',
  'X-Crafts',
  'Aerosoft',
  'Orbx',
  'FSLTL',
  'HiFi Simulation',
  'REX Simulations',
];

const MANUFACTURERS = ['Airbus', 'Boeing', 'Embraer', 'ATR'];

const FLIGHTSIMS = [
  {
    shortName: 'msfs2024',
    name: 'Microsoft Flight Simulator 2024',
    developer: 'Microsoft',
  },
  {
    shortName: 'msfs2020',
    name: 'Microsoft Flight Simulator (2020)',
    developer: 'Microsoft',
  },
  { shortName: 'xp12', name: 'X-Plane 12', developer: 'Laminar Research' },
  { shortName: 'xp11', name: 'X-Plane 11', developer: 'Laminar Research' },
  { shortName: 'p3d', name: 'Prepar3D', developer: 'Lockheed Martin' },
] as const;

const MSFS: SimKey[] = ['msfs2020', 'msfs2024'];
const XPLANE: SimKey[] = ['xp11', 'xp12'];

const AIRCRAFT: {
  name: string;
  code: string;
  developer: string;
  manufacturer: string;
  flightsims: SimKey[];
}[] = [
  {
    name: 'A320neo',
    code: 'A20N',
    developer: 'Asobo Studio',
    manufacturer: 'Airbus',
    flightsims: MSFS,
  },
  {
    name: 'A319',
    code: 'A319',
    developer: 'Fenix Simulations',
    manufacturer: 'Airbus',
    flightsims: MSFS,
  },
  {
    name: 'A320',
    code: 'A320',
    developer: 'Fenix Simulations',
    manufacturer: 'Airbus',
    flightsims: MSFS,
  },
  {
    name: 'A321',
    code: 'A321',
    developer: 'Fenix Simulations',
    manufacturer: 'Airbus',
    flightsims: MSFS,
  },
  {
    name: 'A350-900',
    code: 'A359',
    developer: 'iniBuilds',
    manufacturer: 'Airbus',
    flightsims: ['msfs2024'],
  },
  {
    name: 'ATR 72-600',
    code: 'AT76',
    developer: 'Asobo Studio',
    manufacturer: 'ATR',
    flightsims: MSFS,
  },
  {
    name: '737-800',
    code: 'B738',
    developer: 'PMDG',
    manufacturer: 'Boeing',
    flightsims: [...MSFS, 'p3d'],
  },
  {
    name: '777-200ER',
    code: 'B772',
    developer: 'PMDG',
    manufacturer: 'Boeing',
    flightsims: [...MSFS, 'p3d'],
  },
  {
    name: '737-800',
    code: 'B738',
    developer: 'Laminar Research',
    manufacturer: 'Boeing',
    flightsims: XPLANE,
  },
  {
    name: '777-200ER',
    code: 'B772',
    developer: 'FlightFactor',
    manufacturer: 'Boeing',
    flightsims: XPLANE,
  },
  {
    name: 'A319',
    code: 'A319',
    developer: 'ToLiss',
    manufacturer: 'Airbus',
    flightsims: XPLANE,
  },
  {
    name: 'A321',
    code: 'A321',
    developer: 'ToLiss',
    manufacturer: 'Airbus',
    flightsims: XPLANE,
  },
  {
    name: 'E190',
    code: 'E190',
    developer: 'X-Crafts',
    manufacturer: 'Embraer',
    flightsims: XPLANE,
  },
];

// Addons with airports are scenery and get attached to pictures taken at, or
// flying from or to, one of them. The rest are attached at random.
const ADDONS: {
  name: string;
  developer: string;
  flightsims: SimKey[];
  airports?: string[];
}[] = [
  {
    name: 'Helsinki-Vantaa',
    developer: 'Aerosoft',
    flightsims: [...MSFS, 'xp12'],
    airports: ['EFHK'],
  },
  {
    name: 'Nuuk',
    developer: 'Orbx',
    flightsims: MSFS,
    airports: ['BGGH'],
  },
  {
    name: 'Riga International',
    developer: 'Aerosoft',
    flightsims: MSFS,
    airports: ['EVRA'],
  },
  {
    name: 'Paris Charles de Gaulle',
    developer: 'Aerosoft',
    flightsims: [...MSFS, 'xp12'],
    airports: ['LFPG'],
  },
  {
    name: 'Budapest Liszt Ferenc',
    developer: 'iniBuilds',
    flightsims: MSFS,
    airports: ['LHBP'],
  },
  {
    name: 'Baltic Capitals',
    developer: 'Orbx',
    flightsims: [...MSFS, ...XPLANE],
    airports: ['EYVI', 'EVRA'],
  },
  { name: 'FSLTL Traffic', developer: 'FSLTL', flightsims: MSFS },
  {
    name: 'Active Sky',
    developer: 'HiFi Simulation',
    flightsims: [...MSFS, 'p3d'],
  },
  {
    name: 'Weather Force',
    developer: 'REX Simulations',
    flightsims: ['msfs2020', 'p3d'],
  },
  {
    name: 'Global Buildings',
    developer: 'Orbx',
    flightsims: [...XPLANE, 'p3d'],
  },
];

// Keyed by ICAO so pictures can be matched through their callsign prefix.
const AIRLINES = [
  { icao: 'FIN', iata: 'AY', callsign: 'FINNAIR', name: 'Finnair' },
  { icao: 'KLM', iata: 'KL', callsign: 'KLM', name: 'KLM' },
  { icao: 'BAW', iata: 'BA', callsign: 'SPEEDBIRD', name: 'British Airways' },
  { icao: 'RYR', iata: 'FR', callsign: 'RYANAIR', name: 'Ryanair' },
  { icao: 'WZZ', iata: 'W6', callsign: 'WIZZ AIR', name: 'Wizz Air' },
  { icao: 'AFR', iata: 'AF', callsign: 'AIRFRANS', name: 'Air France' },
  { icao: 'GRL', iata: 'GL', callsign: 'GREENLAND', name: 'Air Greenland' },
  { icao: 'UAL', iata: 'UA', callsign: 'UNITED', name: 'United Airlines' },
  { icao: 'EZY', iata: 'U2', callsign: 'EASY', name: 'easyJet' },
  { icao: 'BTI', iata: 'BT', callsign: 'AIRBALTIC', name: 'airBaltic' },
  { icao: 'DLH', iata: 'LH', callsign: 'LUFTHANSA', name: 'Lufthansa' },
  {
    icao: 'ANA',
    iata: 'NH',
    callsign: 'ALL NIPPON',
    name: 'All Nippon Airways',
  },
  { icao: 'LOT', iata: 'LO', callsign: 'POLLOT', name: 'LOT Polish Airlines' },
  { icao: 'JAL', iata: 'JL', callsign: 'JAPANAIR', name: 'Japan Airlines' },
  { icao: 'EVA', iata: 'BR', callsign: 'EVA', name: 'EVA Air' },
  { icao: 'DAL', iata: 'DL', callsign: 'DELTA', name: 'Delta Air Lines' },
  { icao: 'AAL', iata: 'AA', callsign: 'AMERICAN', name: 'American Airlines' },
  {
    icao: 'ETH',
    iata: 'ET',
    callsign: 'ETHIOPIAN',
    name: 'Ethiopian Airlines',
  },
  { icao: 'GFA', iata: 'GF', callsign: 'GULF AIR', name: 'Gulf Air' },
  {
    icao: 'MEA',
    iata: 'ME',
    callsign: 'CEDAR JET',
    name: 'Middle East Airlines',
  },
  { icao: 'ASL', iata: 'JU', callsign: 'AIR SERBIA', name: 'Air Serbia' },
  { icao: 'CMP', iata: 'CM', callsign: 'COPA', name: 'Copa Airlines' },
  {
    icao: 'UIA',
    iata: 'PS',
    callsign: 'UKRAINE INTERNATIONAL',
    name: 'Ukraine International Airlines',
  },
];

export type Catalog = {
  flightsimIds: number[];
  aircraft: { id: number; flightsimIds: number[] }[];
  addons: { id: number; flightsimIds: number[]; airportIds: number[] }[];
  airlineIdByIcao: Map<string, number>;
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

export async function seedCatalog(tx: Tx): Promise<Catalog> {
  const developerIds = new Map<string, number>();
  for (const name of DEVELOPERS) {
    developerIds.set(
      name,
      await ensureRow(tx, developers, eq(developers.name, name), {
        name,
        addedBy: 'seed',
      }),
    );
  }

  const manufacturerIds = new Map<string, number>();
  for (const name of MANUFACTURERS) {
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

  const flightsimIds = new Map<SimKey, number>();
  for (const sim of FLIGHTSIMS) {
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
            ADDONS.flatMap(({ airports }) => airports ?? []),
          ),
        )
    ).map(({ id, ident }) => [ident, id]),
  );

  const catalogAircraft: Catalog['aircraft'] = [];
  for (const entry of AIRCRAFT) {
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
    catalogAircraft.push({ id, flightsimIds: simIds });
  }

  const catalogAddons: Catalog['addons'] = [];
  for (const entry of ADDONS) {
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
    const airportIds = (entry.airports ?? [])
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
    catalogAddons.push({ id, flightsimIds: simIds, airportIds });
  }

  const airlineIdByIcao = new Map<string, number>();
  for (const airline of AIRLINES) {
    airlineIdByIcao.set(
      airline.icao,
      await ensureRow(tx, airlines, eq(airlines.icao, airline.icao), {
        ...airline,
        addedBy: 'seed',
      }),
    );
  }

  console.log(
    `Catalog: ${FLIGHTSIMS.length} flightsims, ${AIRCRAFT.length} aircraft, ${ADDONS.length} addons, ${AIRLINES.length} airlines.`,
  );

  return {
    flightsimIds: [...flightsimIds.values()],
    aircraft: catalogAircraft,
    addons: catalogAddons,
    airlineIdByIcao,
  };
}
