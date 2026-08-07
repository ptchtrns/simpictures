import 'server-only';

import { createHash, timingSafeEqual } from 'node:crypto';

/*
 * Constant-time string comparison for API keys. Both sides are hashed first so
 * inputs of different lengths can be compared without leaking the length.
 */
export function safeCompare(a: string, b: string): boolean {
  const hashA = createHash('sha256').update(a).digest();
  const hashB = createHash('sha256').update(b).digest();
  return timingSafeEqual(hashA, hashB);
}
