export const pictureCategories = [
  {
    value: 'formation_events' as const,
    label: 'Formation & Events',
    aircraftRequired: false,
  },
  {
    value: 'cockpit_systems_avionics' as const,
    label: 'Cockpit, Systems & Avionics',
    aircraftRequired: true,
  },
  {
    value: 'interior_wing_view' as const,
    label: 'Interior & Wing View',
    aircraftRequired: true,
  },
  {
    value: 'aircraft_detail' as const,
    label: 'Aircraft Detail',
    aircraftRequired: true,
  },
  { value: 'aircraft' as const, label: 'Aircraft', aircraftRequired: true },
  {
    value: 'ground_operations' as const,
    label: 'Ground Operations',
    aircraftRequired: false,
  },
  {
    value: 'airport' as const,
    label: 'Airport',
    aircraftRequired: false,
  },
  {
    value: 'environment_scenery_atmosphere' as const,
    label: 'Environment, Scenery & Atmosphere',
    aircraftRequired: false,
  },
];

export const pictureCategoryValues = pictureCategories.map((cat) => cat.value);

export type PictureCategoryValue = (typeof pictureCategoryValues)[number];

export const pictureCategoriesOptions = pictureCategories.map((cat) => ({
  value: cat.value,
  label: cat.label,
}));

export type PictureCategory = (typeof pictureCategories)[number];

export function isAircraftRequired(category: PictureCategoryValue): boolean {
  return (
    pictureCategories.find((cat) => cat.value === category)?.aircraftRequired ??
    false
  );
}
