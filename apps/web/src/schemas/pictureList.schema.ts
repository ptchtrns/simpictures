import { z } from 'zod';
import {
  allowedRatios,
  pictureCategories,
  type PictureCategoryValue,
  type PictureSubcategoryValue,
} from '@simpictures/shared';

/*
 * The one definition of a picture list query, shared by the feed API, the
 * pages that render a feed and the client. Every field maps to one URL
 * parameter, repeated for lists, so a list can be addressed by its URL and
 * every side reads it the same way.
 */

export const pictureStatuses = [
  'published',
  'drafted',
  'highlighted',
  'all',
  'queued',
  'submitted_highlight',
  'rejected',
] as const;
export type PictureStatus = (typeof pictureStatuses)[number];

// Keys the feed can be ordered by, their SQL lives in allowedSorts.
export const pictureSorts = ['acceptedAt', 'createdAt', 'likes'] as const;
export type SortBy = (typeof pictureSorts)[number];

export const sortOrders = ['desc', 'asc'] as const;
export type SortOrder = (typeof sortOrders)[number];

export const pictureRatios = allowedRatios.picture;
export type PictureRatio = (typeof pictureRatios)[number];

export const CC_BY_ND_LICENSE = 'CC BY-ND 4.0';
// Pictures without a license are older ones, counted as All Rights Reserved.
export const pictureLicenseFilters = [
  'cc_by_nd',
  'all_rights_reserved',
] as const;
export type PictureLicenseFilter = (typeof pictureLicenseFilters)[number];

/**
 * A whole category ("airport") or one subcategory of it ("airport:ramp").
 * Subcategory values repeat across categories, so they carry their category.
 */
export type CategorySelection =
  PictureCategoryValue | `${PictureCategoryValue}:${PictureSubcategoryValue}`;

const categorySelections = pictureCategories.flatMap((cat) => [
  cat.value,
  ...cat.subcategories.map((sub) => `${cat.value}:${sub.value}`),
]) as CategorySelection[];

const subcategoryValues = [
  ...new Set(
    pictureCategories.flatMap((cat) => cat.subcategories.map((s) => s.value)),
  ),
] as PictureSubcategoryValue[];

export const splitCategorySelection = (selection: CategorySelection) => {
  const [category, subcategory] = selection.split(':');
  return {
    category: category as PictureCategoryValue,
    subcategory: subcategory as PictureSubcategoryValue | undefined,
  };
};

/**
 * One spelling per selection: a whole category stands for its subcategories,
 * and every subcategory of a category picked becomes the whole category.
 */
export function normalizeCategorySelections(
  selections: readonly CategorySelection[],
): CategorySelection[] {
  const picked = new Set(selections);
  return pictureCategories.flatMap((cat): CategorySelection[] => {
    if (picked.has(cat.value)) return [cat.value];
    const subs = cat.subcategories
      .map((sub) => `${cat.value}:${sub.value}` as CategorySelection)
      .filter((value) => picked.has(value));
    return subs.length === cat.subcategories.length ? [cat.value] : subs;
  });
}

export type PicturesFilter = {
  userId?: number;
  status?: PictureStatus;
  // Pictures showing the addon, as their aircraft or as an addon
  addonId?: number;
  // Pictures showing any addon of the group, like addonId
  addonGroupId?: number;
  // Pictures taken at, departing from or arriving at the airport
  airportId?: number;
  // Pictures taken at airports of the country, by ISO code
  country?: string;
  airlineIds?: number[];
  // Pictures of the airframe, ignoring case and anything but letters and digits
  aircraftRegistration?: string;
  // Pictures whose aircraft addon is of the type, by ICAO type designator
  aircraftTypeDesignators?: string[];
  // Airports by ICAO code, any case: where the picture was taken, and the
  // flight's departure and arrival
  locationAirportIcaos?: string[];
  departureAirportIcaos?: string[];
  arrivalAirportIcaos?: string[];
  flightsimIds?: number[];
  categories?: CategorySelection[];
  excludedSubcategories?: PictureSubcategoryValue[];
  aspectRatios?: PictureRatio[];
  licenses?: PictureLicenseFilter[];
  sortBy?: SortBy;
  order?: SortOrder;
};
export type PicturesFilterKey = keyof PicturesFilter;

/** Values a filter takes when it leaves the field out. */
export const picturesFilterDefaults = {
  status: 'published',
  sortBy: 'acceptedAt',
  order: 'desc',
} as const satisfies PicturesFilter;

const paramNames = {
  status: 'status',
  userId: 'user_id',
  addonId: 'addon_id',
  addonGroupId: 'addon_group_id',
  airportId: 'airport_id',
  country: 'country',
  airlineIds: 'airline_id',
  aircraftRegistration: 'aircraft_reg',
  aircraftTypeDesignators: 'aircraft_type',
  locationAirportIcaos: 'airport',
  departureAirportIcaos: 'departure',
  arrivalAirportIcaos: 'arrival',
  flightsimIds: 'flightsim_id',
  categories: 'category',
  excludedSubcategories: 'exclude_subcategory',
  aspectRatios: 'ratio',
  licenses: 'license',
  sortBy: 'sort_by',
  order: 'order',
} as const satisfies Record<PicturesFilterKey, string>;

export const picturesFilterParamNames: Readonly<
  Record<PicturesFilterKey, string>
> = paramNames;

export const picturesFilterKeys = Object.keys(
  paramNames,
) as PicturesFilterKey[];

// Keeps a query to a sane size however long the URL is.
const MAX_LIST_ITEMS = 30;
export const MAX_REGISTRATION_LENGTH = 20;

// Invalid values are dropped rather than rejected, as list URLs get shared
// and edited by hand. A dropped field falls back to its default.
const id = z.coerce.number().int().positive();
const icao = z.string().trim().toUpperCase().min(1).max(10);
const designator = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{2,4}$/);

/** A list that keeps its valid items, each once, and drops the rest. */
const list = <T>(item: z.ZodType<T>) =>
  z
    .array(z.unknown())
    .transform((items) => [
      ...new Set(
        items.flatMap((value) => {
          const result = item.safeParse(value);
          return result.success ? [result.data] : [];
        }),
      ),
    ])
    .transform((items) => items.slice(0, MAX_LIST_ITEMS))
    .optional()
    .catch(undefined);

const single = <T>(item: z.ZodType<T>) => item.optional().catch(undefined);

export const picturesFilterSchema: z.ZodType<PicturesFilter, unknown> =
  z.object({
    status: single(z.enum(pictureStatuses)),
    userId: single(id),
    addonId: single(id),
    addonGroupId: single(id),
    airportId: single(id),
    country: single(
      z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^[A-Z]{2}$/),
    ),
    airlineIds: list(id),
    aircraftRegistration: single(
      z
        .string()
        .trim()
        .max(MAX_REGISTRATION_LENGTH)
        .transform((value) => value || undefined),
    ),
    aircraftTypeDesignators: list(designator),
    locationAirportIcaos: list(icao),
    departureAirportIcaos: list(icao),
    arrivalAirportIcaos: list(icao),
    flightsimIds: list(id),
    categories: list(z.enum(categorySelections)).transform(
      (values) => values && normalizeCategorySelections(values),
    ),
    excludedSubcategories: list(z.enum(subcategoryValues)),
    aspectRatios: list(z.enum(pictureRatios)),
    licenses: list(z.enum(pictureLicenseFilters)),
    sortBy: single(z.enum(pictureSorts)),
    order: single(z.enum(sortOrders)),
  });

const listKeys = new Set<PicturesFilterKey>([
  'airlineIds',
  'aircraftTypeDesignators',
  'locationAirportIcaos',
  'departureAirportIcaos',
  'arrivalAirportIcaos',
  'flightsimIds',
  'categories',
  'excludedSubcategories',
  'aspectRatios',
  'licenses',
]);

/** Leaves out unset fields, so equal filters serialize and hash alike. */
const compact = (filter: PicturesFilter): PicturesFilter =>
  Object.fromEntries(
    Object.entries(filter).filter(
      ([, value]) =>
        value !== undefined &&
        value !== '' &&
        !(Array.isArray(value) && value.length === 0),
    ),
  );

/**
 * The filter with its defaults filled in and its lists in one order, the
 * form used for cache keys.
 */
export const normalizePicturesFilter = (
  filter: PicturesFilter,
): PicturesFilter =>
  Object.fromEntries(
    Object.entries({ ...picturesFilterDefaults, ...compact(filter) }).map(
      ([key, value]) => [key, Array.isArray(value) ? [...value].sort() : value],
    ),
  );

type ParamsInput =
  URLSearchParams | Record<string, string | string[] | undefined>;

const toSearchParams = (input: ParamsInput) => {
  if (input instanceof URLSearchParams) return input;
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(input)) {
    for (const item of [value ?? []].flat()) params.append(name, item);
  }
  return params;
};

/**
 * Reads a filter from URL parameters, only the given fields so a page cannot
 * be pointed at another list than its own.
 */
export function parsePicturesFilter(
  input: ParamsInput,
  keys: readonly PicturesFilterKey[] = picturesFilterKeys,
): PicturesFilter {
  const params = toSearchParams(input);
  const raw: Record<string, unknown> = {};
  for (const key of keys) {
    const name = paramNames[key];
    raw[key] = listKeys.has(key)
      ? params.getAll(name)
      : (params.get(name) ?? undefined);
  }
  return compact(picturesFilterSchema.parse(raw));
}

/** URL parameters of a filter, without the default values when asked. */
export function toPicturesFilterParams(
  filter: PicturesFilter,
  { omitDefaults = false }: { omitDefaults?: boolean } = {},
) {
  const params = new URLSearchParams();
  const values = compact(filter);
  for (const key of picturesFilterKeys) {
    const value = values[key];
    if (value === undefined) continue;
    if (
      omitDefaults &&
      picturesFilterDefaults[key as keyof typeof picturesFilterDefaults] ===
        value
    )
      continue;
    for (const item of [value].flat())
      params.append(paramNames[key], String(item));
  }
  return params;
}

/** Stable identity of a filter, equal for filters that select the same list. */
export const picturesFilterId = (filter: PicturesFilter) =>
  toPicturesFilterParams(normalizePicturesFilter(filter)).toString();
