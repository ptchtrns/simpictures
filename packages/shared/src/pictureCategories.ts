export const pictureCategories = [
  {
    value: 'formation_events' as const,
    label: 'Formation & Events',
    aircraftRequired: false,
    locationRequired: true,
    aircraftConnector: null as string | null,
    subcategories: [
      {
        value: 'group_flight' as const,
        label: 'Group Flight',
        titleLabel: 'Group Flight',
        locationPreposition: 'at',
      },
      {
        value: 'formation_flying' as const,
        label: 'Formation Flying',
        titleLabel: 'Formation Flying',
        locationPreposition: 'at',
      },
      {
        value: 'airshow' as const,
        label: 'Airshow',
        titleLabel: 'Airshow',
        locationPreposition: 'at',
      },
      {
        value: 'aerial_refueling' as const,
        label: 'Aerial Refueling',
        titleLabel: 'Aerial Refueling',
        locationPreposition: 'at',
      },
      {
        value: 'multiplayer_event' as const,
        label: 'Multiplayer Event',
        titleLabel: 'Multiplayer Event',
        locationPreposition: 'at',
      },
    ],
  },
  {
    value: 'aircraft_detail' as const,
    label: 'Aircraft Detail',
    aircraftRequired: true,
    locationRequired: false,
    aircraftConnector: 'of' as string | null,
    subcategories: [
      {
        value: 'cockpit' as const,
        label: 'Cockpit',
        titleLabel: 'Cockpit',
        locationPreposition: 'at',
      },
      {
        value: 'passenger_cabin' as const,
        label: 'Passenger Cabin',
        titleLabel: 'Passenger Cabin',
        locationPreposition: 'at',
      },
      {
        value: 'cargo_hold' as const,
        label: 'Cargo Hold',
        titleLabel: 'Cargo Hold',
        locationPreposition: 'at',
      },
      {
        value: 'wing_view' as const,
        label: 'Wing View',
        titleLabel: 'Wing View',
        locationPreposition: 'at',
      },
      {
        value: 'engine' as const,
        label: 'Engine',
        titleLabel: 'Engine',
        locationPreposition: 'at',
      },
      {
        value: 'landing_gear' as const,
        label: 'Landing Gear',
        titleLabel: 'Landing Gear',
        locationPreposition: 'at',
      },
      {
        value: 'winglet' as const,
        label: 'Winglet',
        titleLabel: 'Winglet',
        locationPreposition: 'at',
      },
      {
        value: 'nose' as const,
        label: 'Nose',
        titleLabel: 'Nose',
        locationPreposition: 'at',
      },
      {
        value: 'wing_control_surfaces' as const,
        label: 'Wing & Control Surfaces',
        titleLabel: 'Wing & Control Surfaces',
        locationPreposition: 'at',
      },
      {
        value: 'livery_detail' as const,
        label: 'Livery Detail',
        titleLabel: 'Livery Detail',
        locationPreposition: 'at',
      },
      {
        value: 'other_exterior' as const,
        label: 'Other',
        titleLabel: 'Exterior Detail',
        locationPreposition: 'at',
      },
    ],
  },
  {
    value: 'aircraft' as const,
    label: 'Aircraft',
    aircraftRequired: true,
    locationRequired: true,
    aircraftConnector: null as string | null,
    subcategories: [
      {
        value: 'ramp' as const,
        label: 'On the Ramp',
        titleLabel: 'On the Ramp',
        locationPreposition: 'at',
      },
      {
        value: 'pushback' as const,
        label: 'Pushback',
        titleLabel: 'Pushing Back',
        locationPreposition: 'at',
      },
      {
        value: 'taxi' as const,
        label: 'Taxiing',
        titleLabel: 'Taxiing',
        locationPreposition: 'at',
      },
      {
        value: 'takeOff' as const,
        label: 'Takeoff',
        titleLabel: 'Taking Off',
        locationPreposition: 'from',
      },
      {
        value: 'landing' as const,
        label: 'Landing',
        titleLabel: 'Landing',
        locationPreposition: 'at',
      },
      {
        value: 'goAround' as const,
        label: 'Go-Around',
        titleLabel: 'Going Around',
        locationPreposition: 'at',
      },
      {
        value: 'approach' as const,
        label: 'Approach',
        titleLabel: 'On Approach',
        locationPreposition: 'to',
      },
      {
        value: 'climb' as const,
        label: 'Climb',
        titleLabel: 'Climbing',
        locationPreposition: 'from',
      },
      {
        value: 'descend' as const,
        label: 'Descent',
        titleLabel: 'Descending',
        locationPreposition: 'into',
      },
      {
        value: 'cruise' as const,
        label: 'Cruise',
        titleLabel: 'Cruising',
        locationPreposition: 'over',
      },
    ],
  },
  {
    value: 'airport' as const,
    label: 'Airport',
    aircraftRequired: false,
    locationRequired: true,
    aircraftConnector: null as string | null,
    subcategories: [
      {
        value: 'airport_overview' as const,
        label: 'Airport Overview',
        titleLabel: 'Airport Overview',
        locationPreposition: 'at',
      },
      {
        value: 'terminal' as const,
        label: 'Terminal',
        titleLabel: 'Terminal',
        locationPreposition: 'at',
      },
      {
        value: 'control_tower' as const,
        label: 'Control Tower',
        titleLabel: 'Control Tower',
        locationPreposition: 'at',
      },
      {
        value: 'runway' as const,
        label: 'Runway',
        titleLabel: 'Runway',
        locationPreposition: 'at',
      },
      {
        value: 'ramp' as const,
        label: 'Ramp',
        titleLabel: 'Ramp',
        locationPreposition: 'at',
      },
      {
        value: 'ground_operations' as const,
        label: 'Ground Operations',
        titleLabel: 'Ground Operations',
        locationPreposition: 'at',
      },
    ],
  },
  {
    value: 'environment_scenery_atmosphere' as const,
    label: 'Environment, Scenery & Atmosphere',
    aircraftRequired: false,
    locationRequired: true,
    aircraftConnector: null as string | null,
    subcategories: [
      {
        value: 'landscape' as const,
        label: 'Landscape & Terrain',
        titleLabel: 'Landscape',
        locationPreposition: 'at',
      },
      {
        value: 'cityscape' as const,
        label: 'Cityscape',
        titleLabel: 'Cityscape',
        locationPreposition: 'at',
      },
      {
        value: 'weather' as const,
        label: 'Weather & Clouds',
        titleLabel: 'Weather',
        locationPreposition: 'at',
      },
      {
        value: 'sunset_sunrise' as const,
        label: 'Sunset / Sunrise',
        titleLabel: 'Sunset / Sunrise',
        locationPreposition: 'at',
      },
      {
        value: 'moonshot' as const,
        label: 'Moonshot',
        titleLabel: 'Moonshot',
        locationPreposition: 'over',
      },
      {
        value: 'other_environment' as const,
        label: 'Other',
        titleLabel: 'Scenery',
        locationPreposition: 'at',
      },
    ],
  },
];

export const pictureCategoryValues = pictureCategories.map((cat) => cat.value);

export type PictureCategoryValue = (typeof pictureCategoryValues)[number];

export const pictureCategoriesOptions = pictureCategories.map((cat) => ({
  value: cat.value,
  label: cat.label,
}));

export type PictureCategory = (typeof pictureCategories)[number];

export type PictureSubcategoryValue =
  (typeof pictureCategories)[number]['subcategories'][number]['value'];

export function isAircraftRequired(category: PictureCategoryValue): boolean {
  return (
    pictureCategories.find((cat) => cat.value === category)?.aircraftRequired ??
    false
  );
}

export function isLocationRequired(category: PictureCategoryValue): boolean {
  return (
    pictureCategories.find((cat) => cat.value === category)?.locationRequired ??
    false
  );
}

export function getSubcategories(category: PictureCategoryValue) {
  return (
    pictureCategories.find((cat) => cat.value === category)?.subcategories ?? []
  );
}

export function getSubcategoryLabel(
  category: PictureCategoryValue,
  subcategory: PictureSubcategoryValue,
): string {
  const cat = pictureCategories.find((c) => c.value === category);
  return (
    cat?.subcategories.find((s) => s.value === subcategory)?.label ??
    subcategory
  );
}

export function findSubcategoryLabel(value: string): string {
  for (const cat of pictureCategories) {
    const sub = cat.subcategories.find((s) => s.value === value);
    if (sub) return sub.label;
  }
  return value;
}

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

type PictureSubcategoryData =
  (typeof pictureCategories)[number]['subcategories'][number];

/**
 * Resolves the category/subcategory config for a picture.
 *
 * Subcategory lookup normally goes through the category, but old pictures
 * only stored a bare `locationPrefix` with no category — and `locationPrefix`
 * was only ever populated for the "aircraft" category, so that's used
 * directly instead of scanning every category for a matching value.
 */
function resolvePictureCategoryData(
  data: Pick<PictureTitleData, 'category' | 'subcategory' | 'locationPrefix'>,
): {
  catData: PictureCategory | null;
  subData: PictureSubcategoryData | null;
} {
  const { category, subcategory, locationPrefix } = data;
  const catData = category
    ? (pictureCategories.find((c) => c.value === category) ?? null)
    : null;

  if (catData && subcategory) {
    const subData =
      catData.subcategories.find((s) => s.value === subcategory) ?? null;
    return { catData, subData };
  }

  if (locationPrefix) {
    const aircraftCatData =
      pictureCategories.find((c) => c.value === 'aircraft') ?? null;
    const subData =
      aircraftCatData?.subcategories.find((s) => s.value === locationPrefix) ??
      null;
    return { catData: aircraftCatData, subData };
  }

  return { catData: null, subData: null };
}

export function getPictureTitleParts(
  data: Pick<PictureTitleData, 'category' | 'subcategory' | 'locationPrefix'>,
): {
  subcategoryLabel: string;
  aircraftConnector: string | null;
  aircraftPrefix: boolean;
  locationPreposition: string;
} {
  const { catData, subData } = resolvePictureCategoryData(data);

  return {
    subcategoryLabel: subData?.titleLabel ?? '',
    aircraftConnector: catData?.aircraftConnector ?? null,
    aircraftPrefix: Boolean(
      catData?.aircraftRequired && catData?.locationRequired,
    ),
    locationPreposition: subData?.locationPreposition ?? 'at',
  };
}

/**
 * "<subcategory> [<connector> <aircraft>] [<preposition> <location>]", e.g.
 * "Cockpit of Airbus A320 at KJFK" or "On the Ramp, Los Angeles".
 *
 * Categories that require both an aircraft and a location (e.g. Aircraft)
 * lead with the aircraft name instead, e.g. "Boeing 737 Pushback at KJFK".
 */
function buildBaseTitle(
  catData: PictureCategory | null,
  subData: PictureSubcategoryData | null,
  data: Pick<
    PictureTitleData,
    'aircraftName' | 'locationAirportIcao' | 'locationString'
  >,
): string {
  const { aircraftName, locationAirportIcao, locationString } = data;
  const label = subData?.titleLabel ?? '';
  const locationPreposition = subData?.locationPreposition ?? 'at';

  let base = label;
  if (catData && !catData.locationRequired && aircraftName) {
    const aircraftConnector = catData.aircraftConnector ?? ',';
    base = label
      ? `${label} ${aircraftConnector} ${aircraftName}`
      : aircraftName;
  } else if (
    catData?.aircraftRequired &&
    catData.locationRequired &&
    aircraftName
  ) {
    base = label ? `${aircraftName} ${label}` : aircraftName;
  }

  if (locationAirportIcao || locationString) {
    return base
      ? `${base} ${locationPreposition} ${locationAirportIcao || locationString}`
      : `${locationPreposition} ${locationAirportIcao || locationString}`;
  }
  return base;
}

/**
 * Builds a human-readable picture title.
 *
 * By default this produces the title shown in the UI, which ends with the
 * flight simulator name (if known). Pass `{ seo: true }` for the SEO/alt-text
 * variant, which instead appends a "screenshot by <username>" attribution and
 * only mentions the simulator alongside that attribution.
 */
export function getPictureTitle(
  data: PictureTitleData,
  { seo = false }: { seo?: boolean } = {},
): string {
  const { flightsimName, username } = data;
  const { catData, subData } = resolvePictureCategoryData(data);
  const title = buildBaseTitle(catData, subData, data);

  if (seo) {
    return flightsimName && username
      ? `${title} - ${flightsimName} screenshot by ${username}`
      : title;
  }
  return flightsimName ? `${title} - ${flightsimName}` : title;
}
