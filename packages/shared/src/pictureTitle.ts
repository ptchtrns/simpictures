import {
  pictureCategories,
  type PictureCategoryValue,
  type PictureSubcategoryValue,
  type PictureSubcategoryData,
} from './pictureCategories';

export interface PictureTitleData {
  category?: PictureCategoryValue | null;
  subcategory?: PictureSubcategoryValue | null;
  locationPrefix?: string | null;
  aircraftName?: string | null;
  locationAirportIcao?: string | null;
  locationString?: string | null;
  flightsimName?: string | null;
  username?: string | null;
}

/**
 * Old pictures have no category, just a bare `locationPrefix` — always from
 * "aircraft", the only category that used it.
 */
// TODO: Update when category migration is done
function resolveSubcategoryData(
  data: Pick<PictureTitleData, 'category' | 'subcategory' | 'locationPrefix'>,
): PictureSubcategoryData | null {
  const { category, subcategory, locationPrefix } = data;
  const categoryData = category
    ? (pictureCategories.find((c) => c.value === category) ?? null)
    : null;

  if (categoryData && subcategory) {
    return (
      categoryData.subcategories.find((s) => s.value === subcategory) ?? null
    );
  }

  // So, just remove this when migration is done
  if (locationPrefix) {
    const aircraftCategoryData =
      pictureCategories.find((c) => c.value === 'aircraft') ?? null;
    return (
      aircraftCategoryData?.subcategories.find(
        (s) => s.value === locationPrefix,
      ) ?? null
    );
  }

  return null;
}

/**
 * Resolves `{preposition}` in the subcategory's titleTemplate; leaves
 * `{aircraft}`/`{location}` as tokens for callers to fill or split on.
 */
export function getPictureTitleTemplate(
  data: Pick<
    PictureTitleData,
    'category' | 'subcategory' | 'locationPrefix' | 'locationAirportIcao'
  >,
): string {
  const subcategoryData = resolveSubcategoryData(data);
  if (!subcategoryData) return '';

  const locationType: 'airport' | 'custom' = data.locationAirportIcao
    ? 'airport'
    : 'custom';
  const preposition =
    subcategoryData.locationPreposition?.[locationType] ?? 'at';
  return subcategoryData.titleTemplate.replace('{preposition}', preposition);
}

/**
 * Whether `data` has everything the resolved titleTemplate's tokens need
 * (e.g. a template with `{aircraft}` requires `aircraftName`). Use this
 * before rendering a title instead of checking the filled string for
 * emptiness — a template like "{aircraft} Taxiing {preposition} {location}"
 * with only `location` set still fills to a non-empty "Taxiing at KJFK",
 * silently dropping the aircraft.
 */
export function hasTitleData(
  data: Pick<
    PictureTitleData,
    | 'category'
    | 'subcategory'
    | 'locationPrefix'
    | 'locationAirportIcao'
    | 'locationString'
    | 'aircraftName'
  >,
): boolean {
  const template = getPictureTitleTemplate(data);
  if (!template) return false;
  if (template.includes('{aircraft}') && !data.aircraftName) return false;
  if (
    template.includes('{location}') &&
    !data.locationAirportIcao &&
    !data.locationString
  ) {
    return false;
  }
  return true;
}

function fillTitleTemplate(
  template: string,
  values: { aircraft?: string | null; location?: string | null },
): string {
  return template
    .replace('{aircraft}', values.aircraft ?? '')
    .replace('{location}', values.location ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * UI title ends with the flight sim name. `{ seo: true }` swaps that for a
 * "screenshot by <username>" attribution instead, for alt text.
 */
export function getPictureTitle(
  data: PictureTitleData,
  { seo = false }: { seo?: boolean } = {},
): string {
  const {
    flightsimName,
    username,
    aircraftName,
    locationAirportIcao,
    locationString,
  } = data;
  if (!hasTitleData(data)) return 'No Title Available';
  const template = getPictureTitleTemplate(data);
  const title = fillTitleTemplate(template, {
    aircraft: aircraftName,
    location: locationAirportIcao || locationString,
  });

  if (seo) {
    return flightsimName && username
      ? `${title} - ${flightsimName} screenshot by ${username}`
      : title;
  }
  return flightsimName ? `${title} - ${flightsimName}` : title;
}
