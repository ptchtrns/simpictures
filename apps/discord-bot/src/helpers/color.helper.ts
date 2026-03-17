import type { ColorResolvable } from 'discord.js';

/**
 * Converts a hex color string (e.g. "#1DA4DE" or "1DA4DE") to a discord.js ColorResolvable.
 * Returns "Default" if the input is empty or invalid.
 */
export function hexToColor(hex: string | null | undefined): ColorResolvable {
  if (!hex?.trim()) return 'Default';
  const num = parseInt(hex.replace(/^#/, ''), 16);
  return isNaN(num) ? 'Default' : num;
}
