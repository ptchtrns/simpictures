export const locationTypes = [
  {
    value: 'ramp',
    label: 'On ramp in',
  },
  {
    value: 'pushback',
    label: 'Pushing back in',
  },
  {
    value: 'taxi',
    label: 'Taxiing in',
  },
  {
    value: 'takeOff',
    label: 'Taking off from',
  },
  {
    value: 'landing',
    label: 'Landing into',
  },
  {
    value: 'goAround',
    label: 'Going around in',
  },
  {
    value: 'approach',
    label: 'Approaching into',
  },
  {
    value: 'climb',
    label: 'Climbing from',
  },
  {
    value: 'descend',
    label: 'Descending into',
  },
  {
    value: 'cruise',
    label: 'Cruising above',
  },
];

export type LocationType = (typeof locationTypes)[number];

export function convertLocationPrefix(
  prefix: string | null | undefined,
): string {
  if (!prefix) return '';
  return locationTypes.find((t) => t.value === prefix)?.label ?? '';
}
