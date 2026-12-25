import type { PictureSubcategoryValue } from '@simpictures/shared';

/*
 * Photographer styles of the recap, named after what most pictures of a
 * member show. Subjects complete "9 of 20 pictures ...".
 */
const STYLES = {
  flightDeck: { name: 'Flight Deck Resident', subject: 'of the cockpit' },
  windowSeat: {
    name: 'Window Seat Regular',
    subject: 'of the cabin or the wing',
  },
  detail: { name: 'Detail Hunter', subject: 'up close to the aircraft' },
  ground: { name: 'Ramp Agent', subject: 'on the ground' },
  runway: {
    name: 'Threshold Spotter',
    subject: 'of takeoffs, approaches and landings',
  },
  airborne: { name: 'Cruising Altitude Local', subject: 'up in the air' },
  airport: { name: 'Terminal Architect', subject: 'of airports' },
  operations: { name: 'Wingman', subject: 'of events and operations' },
  scenery: { name: 'Horizon Chaser', subject: 'of the scenery' },
} as const;

type StyleKey = keyof typeof STYLES;

const STYLE_OF: Record<PictureSubcategoryValue, StyleKey> = {
  cockpit: 'flightDeck',
  passenger_cabin: 'windowSeat',
  wing_view: 'windowSeat',
  livery_detail: 'detail',
  other_detail: 'detail',
  ramp: 'ground',
  pushback: 'ground',
  taxi: 'ground',
  ground_handling: 'ground',
  takeOff: 'runway',
  landing: 'runway',
  goAround: 'runway',
  approach: 'runway',
  climb: 'airborne',
  cruise: 'airborne',
  descend: 'airborne',
  aerobatics: 'airborne',
  airport_overview: 'airport',
  spotting_location: 'airport',
  terminal: 'airport',
  control_tower: 'airport',
  runway: 'airport',
  group_flight: 'operations',
  formation_flying: 'operations',
  airshow: 'operations',
  aerial_refueling: 'operations',
  multiplayer_event: 'operations',
  traffic: 'operations',
  emergency_services: 'operations',
  military_operations: 'operations',
  landscape: 'scenery',
  cityscape: 'scenery',
  weather: 'scenery',
  sunset_sunrise: 'scenery',
  moonshot: 'scenery',
  other_environment: 'scenery',
};

/* The style most of the pictures match, null without any. */
export const photographerStyle = (
  rows: { subcategory: PictureSubcategoryValue; pictureCount: number }[],
) => {
  const counts = new Map<StyleKey, number>();
  for (const { subcategory, pictureCount } of rows) {
    const key = STYLE_OF[subcategory];
    counts.set(key, (counts.get(key) ?? 0) + pictureCount);
  }
  const [top] = [...counts].sort(([, a], [, b]) => b - a);
  return top ? { ...STYLES[top[0]], pictureCount: top[1] } : null;
};
