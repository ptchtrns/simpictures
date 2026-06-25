export const pictureCategoryValues = [
  'formation_events',
  'cockpit_systems_avionics',
  'interior_wing_view',
  'detail_shots',
  'aircraft',
  'ground_operations',
  'airport_infrastructure',
  'environment_scenery_atmosphere',
] as const;

export type PictureCategoryValue = (typeof pictureCategoryValues)[number];

export const pictureCategories = [
  { value: 'formation_events' as const, label: 'Formation & Events' },
  {
    value: 'cockpit_systems_avionics' as const,
    label: 'Cockpit, Systems & Avionics',
  },
  { value: 'interior_wing_view' as const, label: 'Interior & Wing View' },
  { value: 'detail_shots' as const, label: 'Detail Shots' },
  { value: 'aircraft' as const, label: 'Aircraft' },
  {
    value: 'ground_operations' as const,
    label: 'Ground Operations, Ramp Shots',
  },
  {
    value: 'airport_infrastructure' as const,
    label: 'Airport & Infrastructure',
  },
  {
    value: 'environment_scenery_atmosphere' as const,
    label: 'Environment, Scenery & Atmosphere',
  },
];

export type PictureCategory = (typeof pictureCategories)[number];
