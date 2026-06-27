export const pictureCategories = [
  {
    value: 'formation_events' as const,
    label: 'Formation & Events',
    aircraftRequired: false,
    locationRequired: true,
    subcategories: [
      { value: 'group_flight' as const, label: 'Group Flight' },
      { value: 'formation_flying' as const, label: 'Formation Flying' },
      { value: 'airshow' as const, label: 'Airshow' },
      { value: 'aerial_refueling' as const, label: 'Aerial Refueling' },
      { value: 'multiplayer_event' as const, label: 'Multiplayer Event' },
    ],
  },
  {
    value: 'aircraft_detail' as const,
    label: 'Aircraft Detail',
    aircraftRequired: true,
    locationRequired: false,
    subcategories: [
      { value: 'cockpit' as const, label: 'Cockpit' },
      { value: 'passenger_cabin' as const, label: 'Passenger Cabin' },
      { value: 'cargo_hold' as const, label: 'Cargo Hold' },
      { value: 'wing_view' as const, label: 'Wing View' },
      { value: 'engine' as const, label: 'Engine' },
      { value: 'landing_gear' as const, label: 'Landing Gear' },
      { value: 'winglet' as const, label: 'Winglet' },
      { value: 'nose' as const, label: 'Nose' },
      {
        value: 'wing_control_surfaces' as const,
        label: 'Wing & Control Surfaces',
      },
      { value: 'livery_detail' as const, label: 'Livery Detail' },
      { value: 'other_exterior' as const, label: 'Other' },
    ],
  },
  {
    value: 'aircraft' as const,
    label: 'Aircraft',
    aircraftRequired: true,
    locationRequired: true,
    subcategories: [
      { value: 'ramp' as const, label: 'On the Ramp' },
      { value: 'pushback' as const, label: 'Pushback' },
      { value: 'taxi' as const, label: 'Taxiing' },
      { value: 'takeOff' as const, label: 'Takeoff' },
      { value: 'landing' as const, label: 'Landing' },
      { value: 'goAround' as const, label: 'Go-Around' },
      { value: 'approach' as const, label: 'Approach' },
      { value: 'climb' as const, label: 'Climb' },
      { value: 'descend' as const, label: 'Descent' },
      { value: 'cruise' as const, label: 'Cruise' },
    ],
  },
  {
    value: 'airport' as const,
    label: 'Airport',
    aircraftRequired: false,
    locationRequired: true,
    subcategories: [
      { value: 'airport_overview' as const, label: 'Airport Overview' },
      { value: 'terminal' as const, label: 'Terminal' },
      { value: 'control_tower' as const, label: 'Control Tower' },
      { value: 'runway' as const, label: 'Runway' },
      { value: 'ramp' as const, label: 'Ramp' },
      { value: 'ground_operations' as const, label: 'Ground Operations' },
    ],
  },
  {
    value: 'environment_scenery_atmosphere' as const,
    label: 'Environment, Scenery & Atmosphere',
    aircraftRequired: false,
    locationRequired: true,
    subcategories: [
      { value: 'landscape' as const, label: 'Landscape & Terrain' },
      { value: 'cityscape' as const, label: 'Cityscape' },
      { value: 'weather' as const, label: 'Weather & Clouds' },
      { value: 'sunset_sunrise' as const, label: 'Sunset / Sunrise' },
      { value: 'other_environment' as const, label: 'Other' },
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
  const label =
    category && subcategory
      ? getSubcategoryLabel(category, subcategory)
      : locationPrefix
        ? findSubcategoryLabel(locationPrefix)
        : '';

  const parts: string[] = label ? [label] : [];

  if (category && !isLocationRequired(category) && aircraftName) {
    parts.push(aircraftName);
  }

  const base = parts.join(', ');

  let title: string;
  if (locationAirportIcao) {
    title = base
      ? `${base} at ${locationAirportIcao}`
      : `at ${locationAirportIcao}`;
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
