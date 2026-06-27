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
        titleLabel: 'Pushback',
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
        titleLabel: 'Takeoff',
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
        titleLabel: 'Go-Around',
        locationPreposition: 'at',
      },
      {
        value: 'approach' as const,
        label: 'Approach',
        titleLabel: 'Approach',
        locationPreposition: 'to',
      },
      {
        value: 'climb' as const,
        label: 'Climb',
        titleLabel: 'Climb',
        locationPreposition: 'from',
      },
      {
        value: 'descend' as const,
        label: 'Descent',
        titleLabel: 'Descent',
        locationPreposition: 'into',
      },
      {
        value: 'cruise' as const,
        label: 'Cruise',
        titleLabel: 'Cruise',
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

export function getPictureTitleParts({
  category,
  subcategory,
  locationPrefix,
}: {
  category?: PictureCategoryValue | null;
  subcategory?: PictureSubcategoryValue | null;
  locationPrefix?: string | null;
}): {
  subcategoryLabel: string;
  aircraftConnector: string | null;
  locationPreposition: string;
} {
  const catData = category
    ? pictureCategories.find((c) => c.value === category)
    : null;

  let subData:
    | (typeof pictureCategories)[number]['subcategories'][number]
    | null = null;
  if (catData && subcategory) {
    subData =
      catData.subcategories.find((s) => s.value === subcategory) ?? null;
  } else {
    const fallbackValue = subcategory ?? locationPrefix;
    if (fallbackValue) {
      for (const cat of pictureCategories) {
        const found = cat.subcategories.find((s) => s.value === fallbackValue);
        if (found) {
          subData = found;
          break;
        }
      }
    }
  }

  return {
    subcategoryLabel: subData?.titleLabel ?? '',
    aircraftConnector: catData?.aircraftConnector ?? null,
    locationPreposition: subData?.locationPreposition ?? 'at',
  };
}

export function getPictureTitle({
  category,
  subcategory,
  locationPrefix,
  aircraftName,
  locationAirportIcao,
  locationString,
  flightsimName,
  username,
}: {
  category?: PictureCategoryValue | null;
  subcategory?: PictureSubcategoryValue | null;
  locationPrefix?: string | null;
  aircraftName?: string | null;
  locationAirportIcao?: string | null;
  locationString?: string | null;
  flightsimName?: string | null;
  username?: string | null;
}): string {
  const catData = category
    ? pictureCategories.find((c) => c.value === category)
    : null;

  // Find subcategory data — fall back to scanning all categories for legacy locationPrefix
  let subData:
    | (typeof pictureCategories)[number]['subcategories'][number]
    | null = null;
  if (catData && subcategory) {
    subData =
      catData.subcategories.find((s) => s.value === subcategory) ?? null;
  } else {
    const fallbackValue = subcategory ?? locationPrefix;
    if (fallbackValue) {
      for (const cat of pictureCategories) {
        const found = cat.subcategories.find((s) => s.value === fallbackValue);
        if (found) {
          subData = found;
          break;
        }
      }
    }
  }

  const label = subData?.titleLabel ?? '';
  const locationPreposition = subData?.locationPreposition ?? 'at';
  const aircraftConnector = catData?.aircraftConnector ?? null;

  let base = label;

  if (catData && !catData.locationRequired && aircraftName) {
    base = label
      ? `${label} ${aircraftConnector ?? ','} ${aircraftName}`
      : aircraftName;
  }

  let title: string;
  if (locationAirportIcao) {
    title = base
      ? `${base} ${locationPreposition} ${locationAirportIcao}`
      : `${locationPreposition} ${locationAirportIcao}`;
  } else if (locationString) {
    title = base ? `${base}, ${locationString}` : locationString;
  } else {
    title = base;
  }

  if (flightsimName && username) {
    title += ` - ${flightsimName} screenshot by ${username}`;
  }

  return title;
}
