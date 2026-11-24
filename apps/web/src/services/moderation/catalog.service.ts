import 'server-only';

import { ok, err } from '@/lib/utils/result';
import auditLogger from '@/services/auditLogger.service';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  addonExists,
  addonGroupExists,
  addonGroupNameExists,
  addonNameTaken,
  airlineExists,
  countAddonGroupsByIds,
  countAddonsByIds,
  countAircraftTypesByIds,
  countAirlinesByIds,
  countAirportsByIds,
  countDevelopersByIds,
  countFlightsimsByIds,
  developerExists,
  developerNameExists,
  insertAddon,
  insertAddonGroup,
  insertAirline,
  insertDeveloper,
  searchAddonGroups as querySearchAddonGroups,
  searchAircraftTypes as querySearchAircraftTypes,
  selectAirlineAncestorIds,
  selectConflictingDesignators,
  selectFlightsimOptions,
  updateAddon as queryUpdateAddon,
  updateAddonGroup as queryUpdateAddonGroup,
  updateAirline as queryUpdateAirline,
  updateDeveloper as queryUpdateDeveloper,
} from '@/db/queries/catalog';
import {
  findAddons as queryFindAddons,
  findAirlines as queryFindAirlines,
  findDevelopers as queryFindDevelopers,
  type AddonSearchFilters,
} from '@/db/queries/data';
import type {
  AddonGroupInput,
  AddonInput,
  AirlineInput,
  DeveloperInput,
  DEVELOPER_TYPES,
} from '@/schemas/catalog.schema';

/*
 * Adds and edits airlines, developers, addons and addon groups for uploaders
 * to pick from. Each entry records its author in added_by, and each add or
 * edit writes an audit_log row.
 */

export async function getFlightsimOptions() {
  const flightsims = await selectFlightsimOptions();
  return ok(flightsims);
}

export async function findDevelopers(
  filters: { q: string; type?: (typeof DEVELOPER_TYPES)[number]['value'] },
  limit: number,
) {
  const developers = await queryFindDevelopers(filters, limit);
  return ok(developers);
}

export async function findAddons(filters: AddonSearchFilters, limit: number) {
  const addons = await queryFindAddons(filters, limit);
  return ok(addons);
}

export async function searchAircraftTypes(
  q: string,
  options?: { onPublishedPictures?: boolean; limit?: number },
) {
  const aircraftTypes = await querySearchAircraftTypes(q, options);
  return ok(aircraftTypes);
}

export async function searchAddonGroups(q: string) {
  const groups = await querySearchAddonGroups(q);
  return ok(groups);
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

async function checkDeveloperInput(
  input: DeveloperInput,
  developerId?: number,
) {
  if (await developerNameExists(input.name, developerId))
    return err({ reason: 'DeveloperExists' as const });
  return ok(null);
}

export async function createDeveloper(
  input: DeveloperInput,
  manager: SessionUserRow,
) {
  const [inputError] = await checkDeveloperInput(input);
  if (inputError) return err(inputError);

  const { names, links, ...values } = input;
  const developer = await insertDeveloper(
    { ...values, addedBy: String(manager.id) },
    { names, links },
  );

  await auditLogger({
    action: 'developer.create',
    targetType: 'developer',
    targetId: developer.id,
    actorId: manager.id,
    metadata: { catalogName: developer.name },
  });

  return ok(developer);
}

export async function updateDeveloper(
  id: number,
  input: DeveloperInput,
  manager: SessionUserRow,
) {
  if (!(await developerExists(id)))
    return err({ reason: 'DeveloperNotFound' as const });

  const [inputError] = await checkDeveloperInput(input, id);
  if (inputError) return err(inputError);

  const { names, links, ...values } = input;
  const developer = await queryUpdateDeveloper(id, values, { names, links });

  await auditLogger({
    action: 'developer.update',
    targetType: 'developer',
    targetId: developer.id,
    actorId: manager.id,
    metadata: { catalogName: developer.name },
  });

  return ok(developer);
}

export type DeveloperInputError = NonNullable<
  Awaited<ReturnType<typeof updateDeveloper>>[0]
>;

const linkFlightsimIds = (links: { flightsimId: number | null }[]) =>
  links.flatMap(({ flightsimId }) => (flightsimId ? [flightsimId] : []));

/*
 * Checks the entries an addon is about to be linked to, and that none of its
 * main developers has an addon of the same name. addonId is set when editing.
 */
async function checkAddonInput(input: AddonInput, addonId?: number) {
  const developerIds = input.developers.map((d) => d.developerId);
  const mainDeveloperIds = input.developers
    .filter((d) => d.role === 'main')
    .map((d) => d.developerId);
  const flightsimIds = [
    ...new Set([
      ...input.flightsims.map((f) => f.flightsimId),
      ...linkFlightsimIds(input.links),
    ]),
  ];
  const relatedIds = [...new Set(input.relations.map((r) => r.relatedAddonId))];
  if (addonId !== undefined && relatedIds.includes(addonId))
    return err({ reason: 'RelatedToItself' as const });

  const [
    developerCount,
    flightsimCount,
    airportCount,
    aircraftTypeCount,
    relatedCount,
    groupCount,
    nameTaken,
  ] = await Promise.all([
    countDevelopersByIds(developerIds),
    countFlightsimsByIds(flightsimIds),
    countAirportsByIds(input.airportIds),
    countAircraftTypesByIds(input.aircraftTypeIds),
    countAddonsByIds(relatedIds),
    countAddonGroupsByIds(input.groupIds),
    addonNameTaken(input.name, mainDeveloperIds, addonId),
  ]);
  if (developerCount !== developerIds.length)
    return err({ reason: 'DeveloperNotFound' as const });
  if (flightsimCount !== flightsimIds.length)
    return err({ reason: 'FlightsimNotFound' as const });
  if (airportCount !== input.airportIds.length)
    return err({ reason: 'AirportNotFound' as const });
  if (aircraftTypeCount !== input.aircraftTypeIds.length)
    return err({ reason: 'AircraftTypeNotFound' as const });
  if (relatedCount !== relatedIds.length)
    return err({ reason: 'RelatedAddonNotFound' as const });
  if (groupCount !== input.groupIds.length)
    return err({ reason: 'AddonGroupNotFound' as const });
  if (nameTaken) return err({ reason: 'AddonExists' as const });
  return ok(null);
}

const splitAddonInput = ({
  developers,
  flightsims,
  aircraftTypeIds,
  airportIds,
  relations,
  groupIds,
  links,
  ...values
}: AddonInput) => ({
  values,
  rows: {
    developers,
    flightsims,
    aircraftTypeIds,
    airportIds,
    relations,
    groupIds,
    links,
  },
});

export async function createAddon(input: AddonInput, manager: SessionUserRow) {
  const [inputError] = await checkAddonInput(input);
  if (inputError) return err(inputError);

  const { values, rows } = splitAddonInput(input);
  const addon = await insertAddon(
    { ...values, addedBy: String(manager.id) },
    rows,
  );

  await auditLogger({
    action: 'addon.create',
    targetType: 'addon',
    targetId: addon.id,
    actorId: manager.id,
    metadata: { catalogName: addon.name },
  });

  return ok(addon);
}

export async function updateAddon(
  id: number,
  input: AddonInput,
  manager: SessionUserRow,
) {
  if (!(await addonExists(id)))
    return err({ reason: 'AddonNotFound' as const });

  const [inputError] = await checkAddonInput(input, id);
  if (inputError) return err(inputError);

  const { values, rows } = splitAddonInput(input);
  const addon = await queryUpdateAddon(id, values, rows);

  await auditLogger({
    action: 'addon.update',
    targetType: 'addon',
    targetId: addon.id,
    actorId: manager.id,
    metadata: { catalogName: addon.name },
  });

  return ok(addon);
}

export type AddonInputError = NonNullable<
  Awaited<ReturnType<typeof updateAddon>>[0]
>;

async function checkAddonGroupInput(input: AddonGroupInput, groupId?: number) {
  const flightsimIds = [...new Set(linkFlightsimIds(input.links))];
  const [addonCount, flightsimCount, nameTaken] = await Promise.all([
    countAddonsByIds(input.addonIds),
    countFlightsimsByIds(flightsimIds),
    addonGroupNameExists(input.name, groupId),
  ]);
  if (addonCount !== input.addonIds.length)
    return err({ reason: 'AddonNotFound' as const });
  if (flightsimCount !== flightsimIds.length)
    return err({ reason: 'FlightsimNotFound' as const });
  if (nameTaken) return err({ reason: 'AddonGroupExists' as const });
  return ok(null);
}

export async function createAddonGroup(
  input: AddonGroupInput,
  manager: SessionUserRow,
) {
  const [inputError] = await checkAddonGroupInput(input);
  if (inputError) return err(inputError);

  const { addonIds, links, ...values } = input;
  const group = await insertAddonGroup(
    { ...values, addedBy: String(manager.id) },
    { addonIds, links },
  );

  await auditLogger({
    action: 'addon_group.create',
    targetType: 'addon_group',
    targetId: group.id,
    actorId: manager.id,
    metadata: { catalogName: group.name },
  });

  return ok(group);
}

export async function updateAddonGroup(
  id: number,
  input: AddonGroupInput,
  manager: SessionUserRow,
) {
  if (!(await addonGroupExists(id)))
    return err({ reason: 'AddonGroupNotFound' as const });

  const [inputError] = await checkAddonGroupInput(input, id);
  if (inputError) return err(inputError);

  const { addonIds, links, ...values } = input;
  const group = await queryUpdateAddonGroup(id, values, { addonIds, links });

  await auditLogger({
    action: 'addon_group.update',
    targetType: 'addon_group',
    targetId: group.id,
    actorId: manager.id,
    metadata: { catalogName: group.name },
  });

  return ok(group);
}

export type AddonGroupInputError = NonNullable<
  Awaited<ReturnType<typeof updateAddonGroup>>[0]
>;
