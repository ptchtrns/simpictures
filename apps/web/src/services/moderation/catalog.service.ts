import 'server-only';

import { ok, err } from '@/lib/utils/result';
import auditLogger from '@/services/auditLogger.service';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  addonNameExists,
  aircraftNameExists,
  countAirlinesByIds,
  countAirportsByIds,
  countFlightsimsByIds,
  developerExists,
  developerNameExists,
  insertAddon,
  insertAircraft,
  insertAirline,
  insertDeveloper,
  searchDevelopers as querySearchDevelopers,
  selectConflictingDesignators,
  selectFlightsimOptions,
} from '@/db/queries/catalog';
import type {
  CreateAddonInput,
  CreateAircraftInput,
  CreateAirlineInput,
  CreateDeveloperInput,
} from '@/schemas/catalog.schema';

/*
 * Adds airlines, developers, addons and aircraft for uploaders to pick from.
 * Each entry records its author in added_by and writes an audit_log row.
 */

export async function getFlightsimOptions() {
  const flightsims = await selectFlightsimOptions();
  return ok(flightsims);
}

export async function searchDevelopers(q: string) {
  const developers = await querySearchDevelopers(q);
  return ok(developers);
}

/* Checks the references an addon or aircraft is about to be linked to. */
async function checkReferences(
  developerId: number,
  flightsimIds: number[],
  airportIds: number[] = [],
) {
  const [developerFound, flightsimCount, airportCount] = await Promise.all([
    developerExists(developerId),
    countFlightsimsByIds(flightsimIds),
    countAirportsByIds(airportIds),
  ]);
  if (!developerFound) return err({ reason: 'DeveloperNotFound' as const });
  if (flightsimCount !== flightsimIds.length)
    return err({ reason: 'FlightsimNotFound' as const });
  if (airportCount !== airportIds.length)
    return err({ reason: 'AirportNotFound' as const });
  return ok(null);
}

export async function createAirline(
  input: CreateAirlineInput,
  manager: SessionUserRow,
) {
  const { designators, iataCodes, names, relations, ...airlineValues } = input;

  const relatedIds = [
    ...new Set(
      [input.parentId, ...relations.map((r) => r.relatedAirlineId)].filter(
        (id) => id !== null,
      ),
    ),
  ];
  const [relatedCount, takenDesignators] = await Promise.all([
    countAirlinesByIds(relatedIds),
    selectConflictingDesignators(designators),
  ]);
  if (relatedCount !== relatedIds.length)
    return err({ reason: 'RelatedAirlineNotFound' as const });
  if (takenDesignators.length > 0)
    return err({
      reason: 'DesignatorTaken' as const,
      ...takenDesignators[0],
    });

  const airline = await insertAirline(
    { ...airlineValues, addedBy: String(manager.id) },
    { designators, iataCodes, names, relations },
  );

  await auditLogger({
    action: 'airline.create',
    targetType: 'airline',
    targetId: airline.id,
    actorId: manager.id,
    metadata: { catalogName: airline.name },
  });

  return ok(airline);
}

export async function createDeveloper(
  input: CreateDeveloperInput,
  manager: SessionUserRow,
) {
  if (await developerNameExists(input.name))
    return err({ reason: 'DeveloperExists' as const });

  const developer = await insertDeveloper({
    name: input.name,
    addedBy: String(manager.id),
  });

  await auditLogger({
    action: 'developer.create',
    targetType: 'developer',
    targetId: developer.id,
    actorId: manager.id,
    metadata: { catalogName: developer.name },
  });

  return ok(developer);
}

export async function createAddon(
  input: CreateAddonInput,
  manager: SessionUserRow,
) {
  const flightsimIds = [...new Set(input.flightsimIds)];
  const airportIds = [...new Set(input.airportIds)];

  const [referenceError] = await checkReferences(
    input.developerId,
    flightsimIds,
    airportIds,
  );
  if (referenceError) return err(referenceError);

  if (await addonNameExists(input.name, input.developerId))
    return err({ reason: 'AddonExists' as const });

  const addon = await insertAddon({
    name: input.name,
    developerId: input.developerId,
    addedBy: String(manager.id),
    flightsimIds,
    airportIds,
  });

  await auditLogger({
    action: 'addon.create',
    targetType: 'addon',
    targetId: addon.id,
    actorId: manager.id,
    metadata: { catalogName: addon.name },
  });

  return ok(addon);
}

export async function createAircraft(
  input: CreateAircraftInput,
  manager: SessionUserRow,
) {
  const flightsimIds = [...new Set(input.flightsimIds)];

  const [referenceError] = await checkReferences(
    input.developerId,
    flightsimIds,
  );
  if (referenceError) return err(referenceError);

  if (await aircraftNameExists(input.name, input.developerId))
    return err({ reason: 'AircraftExists' as const });

  const aircraft = await insertAircraft({
    name: input.name,
    code: input.code,
    developerId: input.developerId,
    addedBy: String(manager.id),
    flightsimIds,
  });

  await auditLogger({
    action: 'aircraft.create',
    targetType: 'aircraft',
    targetId: aircraft.id,
    actorId: manager.id,
    metadata: { catalogName: aircraft.name },
  });

  return ok(aircraft);
}
