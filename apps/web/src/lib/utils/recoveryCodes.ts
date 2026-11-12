import 'server-only';

import { createHmac, randomInt } from 'node:crypto';
import { getConfig } from '@/lib/config';
import { ok, err } from '@/lib/utils/result';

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

/*
 * Hashes codes as typed, ignoring case, spaces and dashes. Keyed with
 * RECOVERY_CODE_KEY, as the codes are too short to resist offline guessing
 * of a plain hash if the database leaks. Changing the key voids all codes.
 */
export function recoveryCodeHasher() {
  const [configError, config] = getConfig();
  if (configError) return err({ reason: 'Config' as const });

  return ok((code: string) => {
    const normalized = code.toLowerCase().replace(/[\s-]/g, '');
    return createHmac('sha256', config.RECOVERY_CODE_KEY)
      .update(normalized)
      .digest('hex');
  });
}
