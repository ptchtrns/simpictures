export const CUSTOM_ADDON_PREFIX = 'Custom: ';

/**
 * Addon select options always carry a string `value` (react-select's
 * convention), but a picked entry and a free-typed name need to reach the
 * server as distinct JSON types — a real number for the id, a string for the
 * custom name — so the server never has to guess which is which.
 */
export function toAddonPayloadValue(value: string): number | string {
  return value.startsWith(CUSTOM_ADDON_PREFIX) ? value : Number(value);
}
