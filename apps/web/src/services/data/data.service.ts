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
  selectAircraftTypeDetails,
  selectAircraftTypePictureSummary,
  selectAirframeDetails,
  selectAirframePictureSummary,
  selectAirportDetails,
  selectAirportPictureSummary,
  selectCountryDetails,
  selectCountryPictureSummary,
  selectFlightsimDetails,
  selectFlightsimPictureSummary,
  searchAircraft as querySearchAircraft,
  searchAddons as querySearchAddons,
  searchFlightsims as querySearchFlightsims,
  selectAddonDetails,
  selectAddonGroupDetails,
  selectAddonIdByLegacyAircraftId,
  selectIndexableEntries,
  selectDeveloperDetails,
  selectAirlineIndex,
  selectAddonIndex,
  selectAddonAircraftTypeLinks,
  selectAddonAirportLinks,
  selectAddonDeveloperLinks,
  selectAddonFlightsimLinks,
  selectAddonGroupLinks,
  selectCountryAirlineCounts,
  MIN_AIRFRAME_PICTURES,
  findAirframes as queryFindAirframes,
  findAirports as queryFindAirports,
  findFlightsims as queryFindFlightsims,
  type AirlineIndexRow,
} from '@/db/queries/data';
import getCountryName, { findCountries } from '@/lib/utils/getCountryName';
import { flightsimAnchor } from '@/lib/utils/flightsimAnchor';
import {
  ADDON_GROUP_KINDS,
  ADDON_TYPES,
  DEVELOPER_TYPES,
  type AddonType,
} from '@/schemas/catalog.schema';
import { MAX_REGISTRATION_LENGTH } from '@/schemas/pictureList.schema';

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

// The picture summaries are cached per request too, for the same reason.
export const getAirlinePictureSummary = cache(selectAirlinePictureSummary);

// Keyed by a string, as the cache compares arrays by reference.
const addonPictureSummary = cache((addonIds: string) =>
  selectAddonPictureSummary(addonIds.split(',').filter(Boolean).map(Number)),
);

export const getAddonPictureSummary = (addonIds: number[]) =>
  addonPictureSummary(addonIds.join(','));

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

// Airport and type codes are stored in upper case.
export const getAirportDetails = cache(async (code: string) => {
  const airport = /^[A-Z0-9-]+$/i.test(code)
    ? await selectAirportDetails(code.toUpperCase())
    : null;
  if (!airport) return err({ reason: 'AirportNotFound' as const });
  return ok(airport);
});

export const getAirportPictureSummary = cache(selectAirportPictureSummary);

export const getAircraftTypeDetails = cache(async (designator: string) => {
  const type = /^[A-Z0-9]+$/i.test(designator)
    ? await selectAircraftTypeDetails(designator.toUpperCase())
    : null;
  if (!type) return err({ reason: 'AircraftTypeNotFound' as const });
  return ok(type);
});

export const getAircraftTypePictureSummary = cache(
  selectAircraftTypePictureSummary,
);

// Short names are stored in lower case.
export const getFlightsimDetails = cache(async (shortName: string) => {
  const flightsim = /^[a-z0-9-]+$/i.test(shortName)
    ? await selectFlightsimDetails(shortName.toLowerCase())
    : null;
  if (!flightsim) return err({ reason: 'FlightsimNotFound' as const });
  return ok(flightsim);
});

export const getFlightsimPictureSummary = cache(selectFlightsimPictureSummary);

const normalizeRegistration = (registration: string) =>
  registration.toUpperCase().replace(/[^A-Z0-9]/g, '');

export const getAirframeDetails = cache(async (registration: string) => {
  // Route params may arrive percent-encoded, e.g. a space as %20
  const key = normalizeRegistration(registration.replace(/%[0-9a-f]{2}/gi, ''));
  // Longer ones don't fit the picture filter
  const airframe =
    key && key.length <= MAX_REGISTRATION_LENGTH
      ? await selectAirframeDetails(key)
      : null;
  if (!airframe || airframe.pictureCount < MIN_AIRFRAME_PICTURES)
    return err({ reason: 'AirframeNotFound' as const });
  return ok({ ...airframe, key });
});

export const getAirframePictureSummary = cache(selectAirframePictureSummary);

export const getCountryDetails = cache(async (code: string) => {
  const country = code.toUpperCase();
  // Other code formats have names too, only alpha-2 codes are stored
  const name = getCountryName(country);
  if (!/^[A-Z]{2}$/.test(country) || name === country)
    return err({ reason: 'CountryNotFound' as const });
  return ok({ code: country, name, ...(await selectCountryDetails(country)) });
});

export const getCountryPictureSummary = cache(selectCountryPictureSummary);

// Search results of the find page.
export async function findAirports(q: string, limit: number) {
  return ok(await queryFindAirports(q, limit));
}

export async function findFlightsims(q: string, limit: number) {
  return ok(await queryFindFlightsims(q, limit));
}

export async function findAirframes(q: string, limit: number) {
  const key = normalizeRegistration(q);
  if (!key) return ok([]);
  return ok(await queryFindAirframes(key, MIN_AIRFRAME_PICTURES, limit));
}

export async function findCountriesWithAirlines(q: string, limit: number) {
  const found = findCountries(q).slice(0, limit);
  const counts = new Map(
    (await selectCountryAirlineCounts(found.map(({ code }) => code))).map(
      ({ code, airlineCount }) => [code, airlineCount],
    ),
  );
  return ok(
    found.map((country) => ({
      ...country,
      airlineCount: counts.get(country.code) ?? 0,
    })),
  );
}

export async function searchFlightsims(q: string) {
  const flightsims = await querySearchFlightsims(q);
  return ok(flightsims);
}

// Rows of the data pages under the entries they are grouped by.
export type DataGroup<T> = {
  key: string | number;
  title: string;
  // Country whose flag and page the title shows, the title being its name
  countryCode?: string;
  // Muted after the title
  note?: string;
  // Entry page of the grouping entry, if it has one
  href?: string;
  // Opened and scrolled to when in the page URL
  anchor?: string;
  rows: T[];
  groups?: DataGroup<T>[];
};

const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name, 'en', { numeric: true });

// Groups by title, the one for entries without a grouping entry last.
const byTitle = <T>(a: DataGroup<T>, b: DataGroup<T>) =>
  Number(!a.key) - Number(!b.key) ||
  a.title.localeCompare(b.title, 'en', { numeric: true });

const countryTitle = (code: string | null) =>
  code ? getCountryName(code) : 'Unknown country';

// Letter an entry is listed under, without its accent. Digits share one.
const initialOf = (name: string) => {
  const initial = name.normalize('NFD').charAt(0).toUpperCase();
  return /[0-9]/.test(initial) ? '0 to 9' : initial;
};

export async function getAirlineIndex(): Promise<DataGroup<AirlineIndexRow>[]> {
  const airlines = (await selectAirlineIndex()).sort(byName);
  return [...Map.groupBy(airlines, ({ name }) => initialOf(name))].map(
    ([initial, rows]) => ({ key: initial, title: initial, rows }),
  );
}

export async function getAirlineIndexByCountry(): Promise<
  DataGroup<AirlineIndexRow>[]
> {
  const airlines = (await selectAirlineIndex()).sort(byName);
  return [...Map.groupBy(airlines, ({ country }) => country)]
    .map(([country, rows]) => ({
      key: country ?? '',
      title: countryTitle(country),
      countryCode: country ?? undefined,
      rows,
    }))
    .sort(byTitle);
}

// Addons with the developers and simulators of each, and their links to those.
const loadAddons = async (ids?: number[]) => {
  const [addonRows, flightsimLinks, developerLinks] = await Promise.all([
    selectAddonIndex(ids),
    selectAddonFlightsimLinks(ids),
    selectAddonDeveloperLinks(ids),
  ]);
  const flightsimsOf = Map.groupBy(flightsimLinks, ({ addonId }) => addonId);
  const developersOf = Map.groupBy(developerLinks, ({ addonId }) => addonId);
  const addons = addonRows.map((addon) => ({
    ...addon,
    // Short names
    flightsims: (flightsimsOf.get(addon.id) ?? []).map(
      ({ shortName }) => shortName,
    ),
    developers: (developersOf.get(addon.id) ?? [])
      .filter(({ role }) => role === 'main')
      .map(({ developerId, name }) => ({ id: developerId, name })),
  }));
  const addonsById = new Map(addons.map((addon) => [addon.id, addon]));

  // Addons of the links by name, with the fields taken from each link
  const addonsOf = <L extends { addonId: number | null }, F extends object>(
    links: L[],
    fieldsOf: (link: L) => F,
  ) =>
    links
      .flatMap((link) => {
        const addon = link.addonId !== null && addonsById.get(link.addonId);
        return addon ? [{ ...addon, ...fieldsOf(link) }] : [];
      })
      .sort(byName);

  return { addons, addonsOf, flightsimLinks, developerLinks };
};

export type AddonIndexRow = Awaited<
  ReturnType<typeof loadAddons>
>['addons'][number];

export type FlightsimAddonRow = AddonIndexRow & {
  compatibility: string | null;
  includedWithSim: boolean;
};

export type DeveloperAddonRow = AddonIndexRow & {
  role: 'main' | 'secondary' | 'publisher' | null;
};

// Addon tables of the entry pages, by name.
export async function getAddonRows(ids: number[]): Promise<AddonIndexRow[]> {
  if (ids.length === 0) return [];
  const { addons } = await loadAddons(ids);
  return addons.sort(byName);
}

export async function getDeveloperAddonRows(
  addons: { id: number; role: DeveloperAddonRow['role'] }[],
): Promise<DeveloperAddonRow[]> {
  if (addons.length === 0) return [];
  const { addonsOf } = await loadAddons(addons.map(({ id }) => id));
  return addonsOf(
    addons.map(({ id, role }) => ({ addonId: id, role })),
    ({ role }) => ({ role }),
  );
}

// By the first of each addon's types, in ADDON_TYPES order.
const groupByType = <T extends AddonIndexRow>(rows: T[]): DataGroup<T>[] => {
  const byType = Map.groupBy(
    rows,
    ({ types }) =>
      ADDON_TYPES.find(({ value }) => (types as AddonType[]).includes(value))
        ?.value,
  );
  return ADDON_TYPES.flatMap(({ value, label }) => {
    const typeRows = byType.get(value);
    return typeRows ? [{ key: value, title: label, rows: typeRows }] : [];
  });
};

export async function getAddonIndexByFlightsim(): Promise<
  DataGroup<FlightsimAddonRow>[]
> {
  const { addons, addonsOf, flightsimLinks } = await loadAddons();
  const unlinked = addons
    .filter(({ flightsims }) => flightsims.length === 0)
    .map((addon) => ({
      ...addon,
      compatibility: null,
      includedWithSim: false,
    }))
    .sort(byName);
  const groups: DataGroup<FlightsimAddonRow>[] = [
    ...Map.groupBy(flightsimLinks, ({ flightsimId }) => flightsimId),
  ].map(([id, links]) => ({
    key: id,
    title: links[0].name,
    href: `/flightsim/${links[0].shortName}`,
    anchor: flightsimAnchor(links[0].shortName),
    rows: [],
    groups: groupByType(
      addonsOf(links, ({ compatibility, includedWithSim }) => ({
        compatibility,
        includedWithSim,
      })),
    ),
  }));
  if (unlinked.length > 0)
    groups.push({
      key: '',
      title: 'No flight simulator',
      rows: [],
      groups: groupByType(unlinked),
    });
  return groups;
}

export async function getAddonIndexByAircraftType(): Promise<
  DataGroup<AddonIndexRow>[]
> {
  const [{ addonsOf }, links] = await Promise.all([
    loadAddons(),
    selectAddonAircraftTypeLinks(),
  ]);
  return [...Map.groupBy(links, ({ manufacturer }) => manufacturer)]
    .map(([manufacturer, ofManufacturer]) => ({
      key: manufacturer ?? '',
      title: manufacturer ?? 'Other aircraft',
      rows: [],
      groups: [
        ...Map.groupBy(ofManufacturer, ({ designator }) => designator),
      ].map(([designator, ofType]) => ({
        key: designator,
        title: designator,
        href: `/aircraft-type/${designator}`,
        note: ofType[0].models?.slice(0, 3).join(', '),
        rows: addonsOf(ofType, () => ({})),
      })),
    }))
    .sort(byTitle);
}

export async function getAddonIndexByAirport(): Promise<
  DataGroup<AddonIndexRow>[]
> {
  const [{ addonsOf }, links] = await Promise.all([
    loadAddons(),
    selectAddonAirportLinks(),
  ]);
  return [...Map.groupBy(links, ({ country }) => country)]
    .map(([country, inCountry]) => ({
      key: country ?? '',
      title: countryTitle(country),
      countryCode: country ?? undefined,
      rows: [],
      groups: [...Map.groupBy(inCountry, ({ airportId }) => airportId)].map(
        ([id, atAirport]) => ({
          key: id,
          title: atAirport[0].code,
          note: atAirport[0].name,
          href: `/airport/${atAirport[0].code}`,
          rows: addonsOf(atAirport, () => ({})),
        }),
      ),
    }))
    .sort(byTitle);
}

// Every developer role counts.
export async function getAddonIndexByDeveloper(): Promise<
  DataGroup<DeveloperAddonRow>[]
> {
  const { addonsOf, developerLinks } = await loadAddons();
  return [...Map.groupBy(developerLinks, ({ developerId }) => developerId)]
    .map(([id, links]) => ({
      key: id,
      title: links[0].name,
      note: DEVELOPER_TYPES.find(({ value }) => value === links[0].type)?.label,
      href: `/developer/${id}`,
      rows: addonsOf(links, ({ role }) => ({ role })),
    }))
    .sort(byTitle);
}

export async function getAddonIndexByGroup(): Promise<
  DataGroup<AddonIndexRow>[]
> {
  const [{ addonsOf }, groupLinks] = await Promise.all([
    loadAddons(),
    selectAddonGroupLinks(),
  ]);
  return [...Map.groupBy(groupLinks, ({ groupId }) => groupId)]
    .map(([id, links]) => ({
      key: id,
      title: links[0].name,
      note: ADDON_GROUP_KINDS.find(({ value }) => value === links[0].kind)
        ?.label,
      href: `/addon-group/${id}`,
      rows: addonsOf(links, () => ({})),
    }))
    .sort(byTitle);
}

/* Paths of the entry pages listed in the sitemap. */
export async function getIndexablePaths(): Promise<string[]> {
  const entries = await selectIndexableEntries();
  return Object.entries({
    addon: entries.addonIds,
    'addon-group': entries.addonGroupIds,
    developer: entries.developerIds,
    flightsim: entries.flightsimShortNames,
    airline: entries.airlineIds,
    airframe: entries.airframeKeys,
    'aircraft-type': entries.aircraftTypeDesignators,
    airport: entries.airportCodes,
    country: entries.countryCodes,
  }).flatMap(([type, keys]) =>
    keys.map((key) => `/${type}/${encodeURIComponent(key)}`),
  );
}
