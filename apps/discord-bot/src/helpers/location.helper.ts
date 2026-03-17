const PREFIX_MAP: Record<string, string> = {
  ramp: 'On ramp in',
  pushback: 'Pushing back in',
  taxi: 'Taxiing in',
  takeOff: 'Taking off from',
  landing: 'Landing into',
  goAround: 'Going around in',
  approach: 'Approaching into',
  climb: 'Climbing from',
  descend: 'Descending into',
  cruise: 'Cruising above',
};

export function convertLocationPrefix(
  prefix: string | null | undefined,
): string {
  if (!prefix) return '';
  return PREFIX_MAP[prefix] ?? '';
}
