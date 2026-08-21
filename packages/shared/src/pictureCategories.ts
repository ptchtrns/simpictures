interface PictureSubcategoryDefinition {
  value: string;
  label: string;
  locationPreposition: { airport: string; custom: string } | null;
  titleTemplate: string;
}

export const pictureCategories = [
  {
    value: 'formation_events' as const,
    label: 'Formation & Events',
    description:
      'Multiple aircraft engaged in a coordinated aerial or multiplayer activity, such as formation flying, airshows, aerial refueling, or multiplayer events (e.g. VATSIM, IVAO). Can be offline or online. The aircraft must be airborne and the activity must be the primary subject.',
    aircraftRequired: false,
    locationRequired: true,
    subcategories: [
      {
        value: 'group_flight' as const,
        label: 'Group Flight',
        locationPreposition: { airport: 'at', custom: 'over' },
        titleTemplate: 'Group Flight {preposition} {location}',
      },
      {
        value: 'formation_flying' as const,
        label: 'Formation Flying',
        locationPreposition: { airport: 'at', custom: 'over' },
        titleTemplate: 'Formation Flying {preposition} {location}',
      },
      {
        value: 'airshow' as const,
        label: 'Airshow',
        locationPreposition: { airport: 'at', custom: 'over' },
        titleTemplate: 'Airshow {preposition} {location}',
      },
      {
        value: 'aerial_refueling' as const,
        label: 'Aerial Refueling',
        locationPreposition: { airport: 'over', custom: 'over' },
        titleTemplate: 'Aerial Refueling {preposition} {location}',
      },
      {
        value: 'multiplayer_event' as const,
        label: 'Multiplayer Event',
        locationPreposition: { airport: 'at', custom: 'over' },
        titleTemplate: 'Multiplayer Event {preposition} {location}',
      },
      {
        value: 'traffic' as const,
        label: 'Traffic',
        locationPreposition: { airport: 'at', custom: 'over' },
        titleTemplate: 'Traffic {preposition} {location}',
      },
    ] satisfies PictureSubcategoryDefinition[],
  },
  {
    value: 'aircraft_detail' as const,
    label: 'Aircraft Detail',
    description:
      "Close-up or partial views focused on a specific component or interior, rather than the whole airframe. Pilot's perspective, cockpit, avionics, passenger cabin, cargo hold, engines, landing gear, wing view etc.",
    aircraftRequired: true,
    locationRequired: false,
    subcategories: [
      {
        value: 'cockpit' as const,
        label: 'Cockpit',
        locationPreposition: null,
        titleTemplate: 'Cockpit of {aircraft}',
      },
      {
        value: 'passenger_cabin' as const,
        label: 'Passenger Cabin',
        locationPreposition: null,
        titleTemplate: 'Passenger Cabin of {aircraft}',
      },
      {
        value: 'cargo_hold' as const,
        label: 'Cargo Hold',
        locationPreposition: null,
        titleTemplate: 'Cargo Hold of {aircraft}',
      },
      {
        value: 'wing_view' as const,
        label: 'Wing View',
        locationPreposition: null,
        titleTemplate: 'Wing View of {aircraft}',
      },
      {
        value: 'engine' as const,
        label: 'Engine',
        locationPreposition: null,
        titleTemplate: 'Engine of {aircraft}',
      },
      {
        value: 'landing_gear' as const,
        label: 'Landing Gear',
        locationPreposition: null,
        titleTemplate: 'Landing Gear of {aircraft}',
      },
      {
        value: 'winglet' as const,
        label: 'Winglet',
        locationPreposition: null,
        titleTemplate: 'Winglet of {aircraft}',
      },
      {
        value: 'nose' as const,
        label: 'Nose',
        locationPreposition: null,
        titleTemplate: 'Nose of {aircraft}',
      },
      {
        value: 'wing_control_surfaces' as const,
        label: 'Wing & Control Surfaces',
        locationPreposition: null,
        titleTemplate: 'Wing & Control Surfaces of {aircraft}',
      },
      {
        value: 'livery_detail' as const,
        label: 'Livery Detail',
        locationPreposition: null,
        titleTemplate: 'Livery Detail of {aircraft}',
      },
      {
        value: 'weapon_bay' as const,
        label: 'Weapon Bay',
        locationPreposition: null,
        titleTemplate: 'Weapon Bay of {aircraft}',
      },
      {
        value: 'other_exterior' as const,
        label: 'Other Exterior Detail',
        locationPreposition: null,
        titleTemplate: 'Exterior Detail of {aircraft}',
      },
    ] satisfies PictureSubcategoryDefinition[],
  },
  {
    value: 'aircraft' as const,
    label: 'Aircraft',
    description:
      "Exterior shots where the aircraft is the main subject and clear, either in flight or on the ground. Serves as documentation of aircraft addons, airframes and liveries. This category has the strictest requirements and the least room for flexibility.\n\n- Aircraft should be vertically centered in the shot **by the center of the fuselage**\n- Should have equal spacing from both sides from the aircraft\n- Not too much and not too little space from the sides of the aircraft\n- Should not be obstructed by objects (ground handling goes into Airport -> Ground Operations subcategory)\n- Aircraft should be clear, have good lighting and contrast in the image\n- Small parts of the aircraft shouldn't be cropped out (e.g. winglets, stabilizers etc.). In some cases, part of the aircraft in the screenshot is accepted, unless there is an applicable subcategory in Aircraft Detail category.",
    aircraftRequired: true,
    locationRequired: true,
    subcategories: [
      {
        value: 'ramp' as const,
        label: 'On the Ramp',
        locationPreposition: { airport: 'at', custom: 'at' },
        titleTemplate: '{aircraft} On the Ramp {preposition} {location}',
      },
      {
        value: 'pushback' as const,
        label: 'Pushback',
        locationPreposition: { airport: 'at', custom: 'at' },
        titleTemplate: '{aircraft} Pushing Back {preposition} {location}',
      },
      {
        value: 'taxi' as const,
        label: 'Taxiing',
        locationPreposition: { airport: 'at', custom: 'at' },
        titleTemplate: '{aircraft} Taxiing {preposition} {location}',
      },
      {
        value: 'takeOff' as const,
        label: 'Takeoff',
        locationPreposition: { airport: 'from', custom: 'from' },
        titleTemplate: '{aircraft} Taking Off {preposition} {location}',
      },
      {
        value: 'landing' as const,
        label: 'Landing',
        locationPreposition: { airport: 'at', custom: 'at' },
        titleTemplate: '{aircraft} Landing {preposition} {location}',
      },
      {
        value: 'goAround' as const,
        label: 'Go-Around',
        locationPreposition: { airport: 'at', custom: 'at' },
        titleTemplate: '{aircraft} Going Around {preposition} {location}',
      },
      {
        value: 'approach' as const,
        label: 'Approach',
        locationPreposition: { airport: 'to', custom: 'to' },
        titleTemplate: '{aircraft} On Approach {preposition} {location}',
      },
      {
        value: 'climb' as const,
        label: 'Climb',
        locationPreposition: { airport: 'from', custom: 'from' },
        titleTemplate: '{aircraft} Climbing {preposition} {location}',
      },
      {
        value: 'descend' as const,
        label: 'Descent',
        locationPreposition: { airport: 'into', custom: 'into' },
        titleTemplate: '{aircraft} Descending {preposition} {location}',
      },
      {
        value: 'cruise' as const,
        label: 'Cruise',
        locationPreposition: { airport: 'over', custom: 'over' },
        titleTemplate: '{aircraft} Cruising {preposition} {location}',
      },
      {
        value: 'aerobatics' as const,
        label: 'Aerobatics',
        locationPreposition: { airport: 'over', custom: 'over' },
        titleTemplate:
          '{aircraft} Performing Aerobatics {preposition} {location}',
      },
    ] satisfies PictureSubcategoryDefinition[],
  },
  {
    value: 'airport' as const,
    label: 'Airport',
    description:
      'Views of airport environments, including terminals, control towers, runways, taxiways, aprons, ground operations, and overall airport layouts.',
    aircraftRequired: false,
    locationRequired: true,
    subcategories: [
      {
        value: 'airport_overview' as const,
        label: 'Airport Overview',
        locationPreposition: { airport: 'at', custom: 'at' },
        titleTemplate: 'Airport Overview {preposition} {location}',
      },
      {
        value: 'spotting_location' as const,
        label: 'Spotting Location',
        locationPreposition: { airport: 'at', custom: 'at' },
        titleTemplate: 'Spotting Location {preposition} {location}',
      },
      {
        value: 'terminal' as const,
        label: 'Terminal',
        locationPreposition: { airport: 'at', custom: 'at' },
        titleTemplate: 'Terminal {preposition} {location}',
      },
      {
        value: 'control_tower' as const,
        label: 'Control Tower',
        locationPreposition: { airport: 'at', custom: 'at' },
        titleTemplate: 'Control Tower {preposition} {location}',
      },
      {
        value: 'runway' as const,
        label: 'Runway',
        locationPreposition: { airport: 'at', custom: 'at' },
        titleTemplate: 'Runway {preposition} {location}',
      },
      {
        value: 'ramp' as const,
        label: 'Ramp',
        locationPreposition: { airport: 'at', custom: 'at' },
        titleTemplate: 'Ramp {preposition} {location}',
      },
      {
        value: 'ground_operations' as const,
        label: 'Ground Operations',
        locationPreposition: { airport: 'at', custom: 'at' },
        titleTemplate: 'Ground Operations {preposition} {location}',
      },
    ] satisfies PictureSubcategoryDefinition[],
  },
  {
    value: 'special_operations' as const,
    label: 'Operations & Missions',
    description:
      'Aircraft performing a specialized civil or military mission where the operation itself is the primary subject, such as air ambulance, search and rescue, firefighting, law enforcement, offshore or utility work. Often off-airport, with landing sites, ground crew or vehicles in frame.',
    aircraftRequired: true,
    locationRequired: true,
    subcategories: [
      {
        value: 'air_ambulance' as const,
        label: 'Air Ambulance & HEMS',
        locationPreposition: { airport: 'at', custom: 'near' },
        titleTemplate:
          '{aircraft} on Air Ambulance Operations {preposition} {location}',
      },
      {
        value: 'search_rescue' as const,
        label: 'Search & Rescue',
        locationPreposition: { airport: 'at', custom: 'near' },
        titleTemplate:
          '{aircraft} on Search & Rescue Operations {preposition} {location}',
      },
      {
        value: 'firefighting' as const,
        label: 'Aerial Firefighting',
        locationPreposition: { airport: 'at', custom: 'over' },
        titleTemplate:
          '{aircraft} on Firefighting Operations {preposition} {location}',
      },
      {
        value: 'law_enforcement' as const,
        label: 'Law Enforcement',
        locationPreposition: { airport: 'at', custom: 'over' },
        titleTemplate:
          '{aircraft} on Law Enforcement Operations {preposition} {location}',
      },
      {
        value: 'offshore_utility' as const,
        label: 'Offshore & Utility',
        locationPreposition: { airport: 'at', custom: 'near' },
        titleTemplate:
          '{aircraft} on Offshore & Utility Operations {preposition} {location}',
      },
      {
        value: 'military_operations' as const,
        label: 'Military Operations',
        locationPreposition: { airport: 'at', custom: 'over' },
        titleTemplate:
          '{aircraft} on Military Operations {preposition} {location}',
      },
    ] satisfies PictureSubcategoryDefinition[],
  },
  {
    value: 'environment_scenery_atmosphere' as const,
    label: 'Environment, Scenery & Atmosphere',
    description:
      'Landscapes, terrain, cities, scenery add-ons, or atmospheric and mood-driven conditions where the environment is a significant part of the composition. Aircraft may be present but is not required to be the primary subject. Dramatic or unconventional lighting, including backlit conditions, is acceptable and often intentional here.',
    aircraftRequired: false,
    locationRequired: true,
    subcategories: [
      {
        value: 'landscape' as const,
        label: 'Landscape & Terrain',
        locationPreposition: { airport: 'at', custom: 'over' },
        titleTemplate: 'Landscape {preposition} {location}',
      },
      {
        value: 'cityscape' as const,
        label: 'Cityscape',
        locationPreposition: { airport: 'at', custom: 'in' },
        titleTemplate: 'Cityscape {preposition} {location}',
      },
      {
        value: 'weather' as const,
        label: 'Weather & Clouds',
        locationPreposition: { airport: 'at', custom: 'over' },
        titleTemplate: 'Weather {preposition} {location}',
      },
      {
        value: 'sunset_sunrise' as const,
        label: 'Sunset / Sunrise',
        locationPreposition: { airport: 'at', custom: 'over' },
        titleTemplate: 'Sunset / Sunrise {preposition} {location}',
      },
      {
        value: 'moonshot' as const,
        label: 'Moonshot',
        locationPreposition: { airport: 'over', custom: 'over' },
        titleTemplate: 'Moonshot {preposition} {location}',
      },
      {
        value: 'other_environment' as const,
        label: 'Other',
        locationPreposition: { airport: 'at', custom: 'over' },
        titleTemplate: 'Scenery/environment {preposition} {location}',
      },
    ] satisfies PictureSubcategoryDefinition[],
  },
];

export type PictureCategory = (typeof pictureCategories)[number];
export type PictureCategoryValue = PictureCategory['value'];
export type PictureSubcategoryData = PictureCategory['subcategories'][number];
export type PictureSubcategoryValue = PictureSubcategoryData['value'];
