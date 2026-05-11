export const locationTypes = [
  {
    value: 'ramp',
    label: 'On the ramp at',
  },
  {
    value: 'pushback',
    label: 'Pushing back at',
  },
  {
    value: 'taxi',
    label: 'Taxiing at',
  },
  {
    value: 'takeOff',
    label: 'Taking off from',
  },
  {
    value: 'landing',
    label: 'Landing at',
  },
  {
    value: 'goAround',
    label: 'Going around at',
  },
  {
    value: 'approach',
    label: 'On approach to',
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
