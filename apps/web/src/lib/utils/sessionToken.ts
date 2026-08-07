import 'server-only';

import { createHash } from 'node:crypto';

/*
 * Session tokens are stored in the database only as SHA-256 hashes, so a leak
 * of the sessions table does not yield usable login tokens. The raw token
 * exists solely in the client's cookie; every lookup hashes it first.
 */
export function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
