// Reference data for dev-seed.ts from data/seed/catalog.json: developers,
// flightsims, addons (aircraft included), addon groups and airlines. Rows are
// matched by natural key (name, short name, labels) and only inserted when
// missing, so rows created by hand locally are reused and re-runs add nothing.
import { readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  and,
  eq,
  inArray,
  isNull,
  or,
  type InferInsertModel,
  type SQL,
} from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import type { createDb } from '../src/index';
import {
  addonAircraftTypes,
  addonCompatibilityEnum,
  addonDeveloperRoleEnum,
  addonDevelopers,
  addonGroupKindEnum,
  addonGroups,
  addonGroupsAddonsRelations,
  addonLinkKindEnum,
  addonLinks,
  addonPricingEnum,
  addonRelationKindEnum,
  addonRelations,
  addonSimLabelEnum,
  addonTypeEnum,
  addonVersionLabelEnum,
  addons,
  addonsAirportsRelations,
  addonsFlightsimsRelations,
  aircraftTypes,
  airlineDesignators,
  airlineIataCodes,
  airlineNameKindEnum,
  airlineNames,
  airlineRelationKindEnum,
  airlineRelations,
  airlineTypeEnum,
  airlines,
  airports,
  developerLinkKindEnum,
  developerLinks,
  developerNameKindEnum,
  developerNames,
  developerTypeEnum,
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

type Enum<T extends { enumValues: readonly string[] }> =
  T['enumValues'][number];

// Addons share names across developers (PMDG and Laminar 737-800) and across
// sims of one developer (Active Sky), so they are referenced by name, main
// developer and labels.
export type AddonRef = {
  name: string;
  developer: string;
  simLabel?: Enum<typeof addonSimLabelEnum>;
  versionLabel?: Enum<typeof addonVersionLabelEnum>;
};

type AddonLink = {
  kind: Enum<typeof addonLinkKindEnum>;
  // Flightsim short name
  flightsim?: string;
  // Left out for in-sim stores such as the MSFS Marketplace
  url?: string;
};

// Dates as YYYY-MM-DD, both ends optional
type Validity = { validFrom?: string; validTo?: string };

// Flightsims are referenced by short name, developers and airlines by name,
// airports by ident and aircraft types by designator. A flightsim given as a
// bare short name is a native one.
export type CatalogData = {
  developers: {
    name: string;
    shortName?: string;
    legalName?: string;
    type?: Enum<typeof developerTypeEnum>;
    otherNames?: { kind: Enum<typeof developerNameKindEnum>; name: string }[];
    links?: { kind: Enum<typeof developerLinkKindEnum>; url: string }[];
  }[];
  flightsims: { shortName: string; name: string; developer: string }[];
  addons: (AddonRef & {
    types: Enum<typeof addonTypeEnum>[];
    otherDevelopers?: {
      name: string;
      role: Enum<typeof addonDeveloperRoleEnum>;
    }[];
    pricing?: Enum<typeof addonPricingEnum>;
    releaseDate?: string;
    flightsims: (
      | string
      | {
          sim: string;
          compatibility?: Enum<typeof addonCompatibilityEnum>;
          includedWithSim?: boolean;
          note?: string;
        }
    )[];
    aircraftTypes?: string[];
    airports?: string[];
    relations?: { kind: Enum<typeof addonRelationKindEnum>; addon: AddonRef }[];
    links?: AddonLink[];
  })[];
  groups: {
    name: string;
    kind: Enum<typeof addonGroupKindEnum>;
    addons: AddonRef[];
    pricing?: Enum<typeof addonPricingEnum>;
    releaseDate?: string;
    description?: string;
    links?: AddonLink[];
  }[];
  // Names are unique here: not every airline has an ICAO code and codes are
  // reused over time.
  airlines: {
    name: string;
    legalName?: string;
    country?: string;
    type?: Enum<typeof airlineTypeEnum>;
    foundedYear?: number;
    ceasedYear?: number;
    parent?: string;
    designators?: (Validity & {
      icao: string;
      callsign?: string;
      primary?: boolean;
      note?: string;
    })[];
    iataCodes?: (Validity & { iata: string; primary?: boolean })[];
    otherNames?: (Validity & {
      kind: Enum<typeof airlineNameKindEnum>;
      name: string;
    })[];
    relations?: (Validity & {
      kind: Enum<typeof airlineRelationKindEnum>;
      airline: string;
    })[];
  }[];
};

export function loadCatalog(): CatalogData {
  return JSON.parse(readFileSync(CATALOG_JSON, 'utf8')) as CatalogData;
}

export const addonKey = ({
  name,
  developer,
  simLabel,
  versionLabel,
}: AddonRef) =>
  [name, simLabel, versionLabel].filter(Boolean).join(' ') + ` (${developer})`;

export const flightsimEntry = (
  entry: CatalogData['addons'][number]['flightsims'][number],
) => (typeof entry === 'string' ? { sim: entry } : entry);

export type Catalog = {
  flightsimIds: Map<string, number>;
  // Keyed by addonKey
  addonIds: Map<string, number>;
  // Keyed by name
  airlineIds: Map<string, number>;
};

const eqOrNull = (column: PgColumn, value: string | undefined) =>
  value === undefined ? isNull(column) : eq(column, value);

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

async function ensureAddonLinks(
  tx: Tx,
  owner: { addonId: number } | { addonGroupId: number },
  links: AddonLink[],
  flightsimIds: Map<string, number>,
) {
  const ownerMatch =
    'addonId' in owner
      ? eq(addonLinks.addonId, owner.addonId)
      : eq(addonLinks.addonGroupId, owner.addonGroupId);
  const [existing] = await tx
    .select({ id: addonLinks.id })
    .from(addonLinks)
    .where(ownerMatch)
    .limit(1);
  // Links have no natural key, existing ones are left as they are.
  if (existing || links.length === 0) return;
  await tx.insert(addonLinks).values(
    links.map((link) => ({
      ...owner,
      kind: link.kind,
      flightsimId: link.flightsim ? flightsimIds.get(link.flightsim)! : null,
      url: link.url ?? null,
    })),
  );
}

export async function seedCatalog(tx: Tx, data: CatalogData): Promise<Catalog> {
  const developerIds = new Map<string, number>();
  for (const developer of data.developers) {
    const id = await ensureRow(
      tx,
      developers,
      eq(developers.name, developer.name),
      {
        name: developer.name,
        shortName: developer.shortName,
        legalName: developer.legalName,
        type: developer.type,
        addedBy: 'seed',
      },
    );
    for (const name of developer.otherNames ?? []) {
      await ensureRow(
        tx,
        developerNames,
        and(
          eq(developerNames.developerId, id),
          eq(developerNames.kind, name.kind),
          eq(developerNames.name, name.name),
        ),
        { developerId: id, ...name },
      );
    }
    for (const link of developer.links ?? []) {
      await ensureRow(
        tx,
        developerLinks,
        and(
          eq(developerLinks.developerId, id),
          eq(developerLinks.url, link.url),
        ),
        { developerId: id, ...link },
      );
    }
    developerIds.set(developer.name, id);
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
            data.addons.flatMap(({ airports = [] }) => airports),
          ),
        )
    ).map(({ id, ident }) => [ident, id]),
  );

  const aircraftTypeIdByDesignator = new Map(
    (
      await tx
        .select({ id: aircraftTypes.id, designator: aircraftTypes.designator })
        .from(aircraftTypes)
        .where(
          inArray(
            aircraftTypes.designator,
            data.addons.flatMap(({ aircraftTypes = [] }) => aircraftTypes),
          ),
        )
    ).map(({ id, designator }) => [designator, id]),
  );

  const addonIds = new Map<string, number>();
  for (const entry of data.addons) {
    const developerId = developerIds.get(entry.developer)!;
    // Matched by name, labels and main developer
    const id = await ensureRow(
      tx,
      addons,
      and(
        eq(addons.name, entry.name),
        eqOrNull(addons.simLabel, entry.simLabel),
        eqOrNull(addons.versionLabel, entry.versionLabel),
        inArray(
          addons.id,
          tx
            .select({ id: addonDevelopers.addonId })
            .from(addonDevelopers)
            .where(
              and(
                eq(addonDevelopers.developerId, developerId),
                eq(addonDevelopers.role, 'main'),
              ),
            ),
        ),
      ),
      {
        name: entry.name,
        simLabel: entry.simLabel,
        versionLabel: entry.versionLabel,
        types: entry.types,
        pricing: entry.pricing,
        releaseDate: entry.releaseDate,
        addedBy: 'seed',
      },
    );
    const addonDeveloperRows = [
      { name: entry.developer, role: 'main' as const },
      ...(entry.otherDevelopers ?? []),
    ];
    for (const { name, role } of addonDeveloperRows) {
      const rowDeveloperId = developerIds.get(name)!;
      await ensureRow(
        tx,
        addonDevelopers,
        and(
          eq(addonDevelopers.addonId, id),
          eq(addonDevelopers.developerId, rowDeveloperId),
        ),
        { addonId: id, developerId: rowDeveloperId, role },
      );
    }
    for (const {
      sim,
      compatibility = 'native',
      ...rest
    } of entry.flightsims.map(flightsimEntry)) {
      const flightsimId = flightsimIds.get(sim)!;
      await ensureRow(
        tx,
        addonsFlightsimsRelations,
        and(
          eq(addonsFlightsimsRelations.addonId, id),
          eq(addonsFlightsimsRelations.flightsimId, flightsimId),
        ),
        { addonId: id, flightsimId, compatibility, ...rest },
      );
    }
    // Airports and aircraft types are only present after the airports:* and
    // aircraft-types:* scripts have run.
    for (const ident of entry.airports ?? []) {
      const airportId = airportIdByIdent.get(ident);
      if (airportId === undefined) continue;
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
    for (const designator of entry.aircraftTypes ?? []) {
      const aircraftTypeId = aircraftTypeIdByDesignator.get(designator);
      if (aircraftTypeId === undefined) continue;
      await ensureRow(
        tx,
        addonAircraftTypes,
        and(
          eq(addonAircraftTypes.addonId, id),
          eq(addonAircraftTypes.aircraftTypeId, aircraftTypeId),
        ),
        { addonId: id, aircraftTypeId },
      );
    }
    await ensureAddonLinks(
      tx,
      { addonId: id },
      entry.links ?? [],
      flightsimIds,
    );
    addonIds.set(addonKey(entry), id);
  }

  // Related addons may come later in the file, so they are linked once all exist.
  for (const entry of data.addons) {
    const addonId = addonIds.get(addonKey(entry))!;
    for (const relation of entry.relations ?? []) {
      const relatedAddonId = addonIds.get(addonKey(relation.addon))!;
      await ensureRow(
        tx,
        addonRelations,
        and(
          eq(addonRelations.addonId, addonId),
          eq(addonRelations.relatedAddonId, relatedAddonId),
          eq(addonRelations.kind, relation.kind),
        ),
        { addonId, relatedAddonId, kind: relation.kind },
      );
    }
  }

  for (const group of data.groups) {
    const groupId = await ensureRow(
      tx,
      addonGroups,
      eq(addonGroups.name, group.name),
      {
        name: group.name,
        kind: group.kind,
        pricing: group.pricing,
        releaseDate: group.releaseDate,
        description: group.description,
        addedBy: 'seed',
      },
    );
    for (const ref of group.addons) {
      const addonId = addonIds.get(addonKey(ref))!;
      await ensureRow(
        tx,
        addonGroupsAddonsRelations,
        and(
          eq(addonGroupsAddonsRelations.addonGroupId, groupId),
          eq(addonGroupsAddonsRelations.addonId, addonId),
        ),
        { addonGroupId: groupId, addonId },
      );
    }
    await ensureAddonLinks(
      tx,
      { addonGroupId: groupId },
      group.links ?? [],
      flightsimIds,
    );
  }

  const airlineIds = new Map<string, number>();
  for (const airline of data.airlines) {
    const primaryIcao = airline.designators?.find(
      ({ primary }) => primary,
    )?.icao;
    // An ICAO code belongs to one airline at a time, so a local airline
    // holding it under another name is reused.
    const match = primaryIcao
      ? or(
          eq(airlines.name, airline.name),
          inArray(
            airlines.id,
            tx
              .select({ id: airlineDesignators.airlineId })
              .from(airlineDesignators)
              .where(
                and(
                  eq(airlineDesignators.icao, primaryIcao),
                  eq(airlineDesignators.isPrimary, true),
                ),
              ),
          ),
        )
      : eq(airlines.name, airline.name);
    const id = await ensureRow(tx, airlines, match, {
      name: airline.name,
      legalName: airline.legalName,
      country: airline.country,
      type: airline.type,
      foundedYear: airline.foundedYear,
      ceasedYear: airline.ceasedYear,
      addedBy: 'seed',
    });
    for (const { primary = false, ...designator } of airline.designators ??
      []) {
      // An airline has one primary designator. Other codes can come back with
      // another callsign (Norwegian NOZ).
      await ensureRow(
        tx,
        airlineDesignators,
        and(
          eq(airlineDesignators.airlineId, id),
          primary
            ? eq(airlineDesignators.isPrimary, true)
            : and(
                eq(airlineDesignators.icao, designator.icao),
                eqOrNull(airlineDesignators.callsign, designator.callsign),
              ),
        ),
        { airlineId: id, isPrimary: primary, ...designator },
      );
    }
    for (const { primary = false, ...code } of airline.iataCodes ?? []) {
      await ensureRow(
        tx,
        airlineIataCodes,
        and(
          eq(airlineIataCodes.airlineId, id),
          primary
            ? eq(airlineIataCodes.isPrimary, true)
            : and(
                eq(airlineIataCodes.iata, code.iata),
                eqOrNull(airlineIataCodes.validFrom, code.validFrom),
              ),
        ),
        { airlineId: id, isPrimary: primary, ...code },
      );
    }
    for (const name of airline.otherNames ?? []) {
      await ensureRow(
        tx,
        airlineNames,
        and(
          eq(airlineNames.airlineId, id),
          eq(airlineNames.kind, name.kind),
          eq(airlineNames.name, name.name),
          eqOrNull(airlineNames.validFrom, name.validFrom),
        ),
        { airlineId: id, ...name },
      );
    }
    airlineIds.set(airline.name, id);
  }
  // Parents and related airlines may come later in the file, so they are
  // linked once all exist.
  for (const airline of data.airlines) {
    const airlineId = airlineIds.get(airline.name)!;
    if (airline.parent) {
      await tx
        .update(airlines)
        .set({ parentId: airlineIds.get(airline.parent)! })
        .where(and(eq(airlines.id, airlineId), isNull(airlines.parentId)));
    }
    for (const { airline: related, ...relation } of airline.relations ?? []) {
      const relatedAirlineId = airlineIds.get(related)!;
      await ensureRow(
        tx,
        airlineRelations,
        and(
          eq(airlineRelations.airlineId, airlineId),
          eq(airlineRelations.relatedAirlineId, relatedAirlineId),
          eq(airlineRelations.kind, relation.kind),
        ),
        { airlineId, relatedAirlineId, ...relation },
      );
    }
  }

  console.log(
    `Catalog: ${data.developers.length} developers, ${data.flightsims.length} flightsims, ${data.addons.length} addons, ${data.groups.length} addon groups, ${data.airlines.length} airlines.`,
  );

  return { flightsimIds, addonIds, airlineIds };
}
