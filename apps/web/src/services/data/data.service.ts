import 'server-only';

import { cache } from 'react';
import { ok, err } from '@/lib/utils/result';
import {
  searchAirports as querySearchAirports,
  searchAirlines as querySearchAirlines,
  selectAirlineById,
  selectPublishedAirlineNames,
  selectAirlineDetails,
  selectAirlinePictureSummary,
  selectAddonPictureSummary,
  searchAircraft as querySearchAircraft,
  searchAddons as querySearchAddons,
  searchFlightsims as querySearchFlightsims,
  selectAddonDetails,
  selectAddonGroupDetails,
  selectAddonIdByLegacyAircraftId,
  selectDeveloperDetails,
  selectAirlineIndex,
  selectAddonIndex,
  selectAddonIndexByGroup,
  selectAddonIndexByFlightsim,
  selectAddonIndexByDeveloper,
  selectAddonIndexByAircraftType,
  selectAddonIndexByAirport,
  type AddonIndexRow,
} from '@/db/queries/data';
import getCountryName from '@/lib/utils/getCountryName';
import { ADDON_TYPES, type AddonType } from '@/schemas/catalog.schema';

type SearchOptions = { onPublishedPictures?: boolean };

export async function searchAirports(q: string, options?: SearchOptions) {
  const airports = await querySearchAirports(q, options);
  return ok(
    airports.map(({ isoCountry, ...airport }) => ({
      ...airport,
      countryCode: isoCountry,
      country: isoCountry ? getCountryName(isoCountry) : null,
    })),
  );
}

export async function searchAirlines(q: string, options?: SearchOptions) {
  const airlines = await querySearchAirlines(q, options);
  return ok(airlines);
}

export async function getPublishedAirlineNames(ids: number[]) {
  return ok(await selectPublishedAirlineNames(ids));
}

export async function getAirline(id: number) {
  const airline = await selectAirlineById(id);
  if (!airline) return err({ reason: 'AirlineNotFound' as const });
  return ok(airline);
}

// Cached per request, the airline page loads it for metadata and content.
export const getAirlineDetails = cache(async (id: number) => {
  const airline = await selectAirlineDetails(id);
  if (!airline) return err({ reason: 'AirlineNotFound' as const });
  return ok(airline);
});

export async function getAirlinePictureSummary(id: number) {
  return await selectAirlinePictureSummary(id);
}

export async function getAddonPictureSummary(addonIds: number[]) {
  return await selectAddonPictureSummary(addonIds);
}

export async function searchAircraft(q: string, flightsimId: number) {
  const aircraft = await querySearchAircraft(q, flightsimId);
  return ok(aircraft);
}

export async function searchAddons(q: string, flightsimId: number) {
  const addons = await querySearchAddons(q, flightsimId);
  return ok(addons);
}

// Cached per request, the entry pages load them for metadata and content.
export const getAddonDetails = cache(async (id: number) => {
  const addon = await selectAddonDetails(id);
  if (!addon) return err({ reason: 'AddonNotFound' as const });
  return ok(addon);
});

export const getDeveloperDetails = cache(async (id: number) => {
  const developer = await selectDeveloperDetails(id);
  if (!developer) return err({ reason: 'DeveloperNotFound' as const });
  return ok(developer);
});

export const getAddonGroupDetails = cache(async (id: number) => {
  const group = await selectAddonGroupDetails(id);
  if (!group) return err({ reason: 'AddonGroupNotFound' as const });
  return ok(group);
});

export async function getAddonIdByLegacyAircraftId(aircraftId: number) {
  const addonId = await selectAddonIdByLegacyAircraftId(aircraftId);
  if (!addonId) return err({ reason: 'AddonNotFound' as const });
  return ok(addonId);
}

export async function searchFlightsims(q: string) {
  const flightsims = await querySearchFlightsims(q);
  return ok(flightsims);
}

// Titled lists of entry names for the database pages.
export type IndexItem = { id: number; name: string };
export type IndexGroup = {
  key: string;
  title: string;
  items: IndexItem[];
  // Entry page of the grouping entry, if it has one
  href?: string;
};

export async function getAirlineIndex() {
  return await selectAirlineIndex();
}

// Countries by name, airlines without one last.
export async function getAirlineIndexByCountry() {
  const groups = new Map<string, IndexGroup>();
  for (const { id, name, country } of await selectAirlineIndex()) {
    const key = country ?? '';
    let group = groups.get(key);
    if (!group) {
      group = {
        key,
        title: country ? getCountryName(country) : 'Unknown country',
        items: [],
      };
      groups.set(key, group);
    }
    group.items.push({ id, name });
  }
  return [...groups.values()].sort(
    (a, b) => Number(!a.key) - Number(!b.key) || a.title.localeCompare(b.title),
  );
}

export async function getAddonIndex() {
  return await selectAddonIndex();
}

// An addon is listed under each of its types, in ADDON_TYPES order.
export async function getAddonIndexByType() {
  const addons = await selectAddonIndex();
  return ADDON_TYPES.map(({ value, label }) => ({
    key: value,
    title: label,
    items: addons
      .filter(({ types }) => (types as AddonType[]).includes(value))
      .map(({ id, name }) => ({ id, name })),
  })).filter((group) => group.items.length > 0);
}

// Rows arrive ordered by group, so groups keep the query order.
const groupAddonRows = (rows: AddonIndexRow[], hrefBase?: string) => {
  const groups = new Map<number, IndexGroup>();
  // Airport links aren't unique, an addon may repeat within its group
  const seen = new Set<string>();
  for (const { groupId, groupName, id, name } of rows) {
    let group = groups.get(groupId);
    if (!group) {
      group = {
        key: String(groupId),
        title: groupName,
        items: [],
        href: hrefBase && `${hrefBase}/${groupId}`,
      };
      groups.set(groupId, group);
    }
    if (id === null || name === null || seen.has(`${groupId}:${id}`)) continue;
    seen.add(`${groupId}:${id}`);
    group.items.push({ id, name });
  }
  return [...groups.values()];
};

export async function getAddonIndexByGroup() {
  return groupAddonRows(await selectAddonIndexByGroup(), '/addon-group');
}

export async function getAddonIndexByFlightsim() {
  return groupAddonRows(await selectAddonIndexByFlightsim());
}

export async function getAddonIndexByDeveloper() {
  return groupAddonRows(await selectAddonIndexByDeveloper(), '/developer');
}

export async function getAddonIndexByAircraftType() {
  return groupAddonRows(await selectAddonIndexByAircraftType());
}

export async function getAddonIndexByAirport() {
  return groupAddonRows(await selectAddonIndexByAirport());
}
