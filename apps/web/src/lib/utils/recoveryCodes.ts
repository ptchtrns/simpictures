import 'server-only';

import { createHash, randomInt } from 'node:crypto';

// No 0/O or 1/I/L, codes are often written down by hand.
const ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz';
const COUNT = 10;
const LENGTH = 10;

/* Ten single-use codes, formatted xxxxx-xxxxx, about 49 bits each. */
export function generateRecoveryCodes(): string[] {
  return Array.from({ length: COUNT }, () => {
    const chars = Array.from(
      { length: LENGTH },
      () => ALPHABET[randomInt(ALPHABET.length)],
    ).join('');
    return `${chars.slice(0, 5)}-${chars.slice(5)}`;
  });
}

/* Hash of the code as typed, ignoring case, spaces and dashes. */
export function hashRecoveryCode(code: string): string {
  const normalized = code.toLowerCase().replace(/[\s-]/g, '');
  return createHash('sha256').update(normalized).digest('hex');
}
