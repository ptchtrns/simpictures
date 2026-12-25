import { formatCount } from './entryFormat';

/* Texts shared by the recap page and its image. */

const EARTH_CIRCUMFERENCE_NM = 21639;

export const aroundEarth = (distance: number) => {
  const laps = distance / EARTH_CIRCUMFERENCE_NM;
  return laps >= 1
    ? `${laps.toFixed(1)} times around the Earth`
    : `${Math.round(laps * 100)}% of the way around the Earth`;
};

export const placeOf = (place: number, total: number) =>
  `#${place} of ${formatCount(total, 'contributor')}`;
