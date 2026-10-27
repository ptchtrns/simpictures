import 'server-only';

import { ok, err } from '@/lib/utils/result';
import auditLogger from '@/services/auditLogger.service';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  addonNameExists,
  aircraftNameExists,
  airlineExists,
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
  selectAirlineAncestorIds,
  selectConflictingDesignators,
  selectFlightsimOptions,
  updateAirline as queryUpdateAirline,
} from '@/db/queries/catalog';
import { findAirlines as queryFindAirlines } from '@/db/queries/data';
import type {
  CreateAddonInput,
  CreateAircraftInput,
  AirlineInput,
  CreateDeveloperInput,
} from '@/schemas/catalog.schema';

/*
 * Adds airlines, developers, addons and aircraft for uploaders to pick from.
 * Each entry records its author in added_by and writes an audit_log row, and
 * so does each airline edit.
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

export async function findAirlines(q: string, limit: number) {
  const airlines = await queryFindAirlines(q, limit);
  return ok(airlines);
}

/*
 * Checks the airlines an airline is about to be linked to, and that its
 * designators are free. airlineId is set when editing an existing airline.
 */
async function checkAirlineInput(input: AirlineInput, airlineId?: number) {
  const relatedIds = [
    ...new Set(
      [
        input.parentId,
        ...input.relations.map((r) => r.relatedAirlineId),
      ].filter((id) => id !== null),
    ),
  ];
  if (airlineId !== undefined && relatedIds.includes(airlineId))
    return err({ reason: 'RelatedToItself' as const });

  const [relatedCount, takenDesignators, parentAncestors] = await Promise.all([
    countAirlinesByIds(relatedIds),
    selectConflictingDesignators(input.designators, airlineId),
    airlineId !== undefined && input.parentId !== null
      ? selectAirlineAncestorIds(input.parentId)
      : ([] as number[]),
  ]);
  if (relatedCount !== relatedIds.length)
    return err({ reason: 'RelatedAirlineNotFound' as const });
  if (airlineId !== undefined && parentAncestors.includes(airlineId))
    return err({ reason: 'ParentLoop' as const });
  if (takenDesignators.length > 0)
    return err({
      reason: 'DesignatorTaken' as const,
      ...takenDesignators[0],
    });
  return ok(null);
}

export async function createAirline(
  input: AirlineInput,
  manager: SessionUserRow,
) {
  const [inputError] = await checkAirlineInput(input);
  if (inputError) return err(inputError);

  const { designators, iataCodes, names, relations, ...airlineValues } = input;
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

export async function updateAirline(
  id: number,
  input: AirlineInput,
  manager: SessionUserRow,
) {
  if (!(await airlineExists(id)))
    return err({ reason: 'AirlineNotFound' as const });

  const [inputError] = await checkAirlineInput(input, id);
  if (inputError) return err(inputError);

  const { designators, iataCodes, names, relations, ...airlineValues } = input;
  const airline = await queryUpdateAirline(id, airlineValues, {
    designators,
    iataCodes,
    names,
    relations,
  });

  await auditLogger({
    action: 'airline.update',
    targetType: 'airline',
    targetId: airline.id,
    actorId: manager.id,
    metadata: { catalogName: airline.name },
  });

  return ok(airline);
}

export type AirlineInputError = NonNullable<
  Awaited<ReturnType<typeof updateAirline>>[0]
>;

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
