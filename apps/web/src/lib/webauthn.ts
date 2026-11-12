import 'server-only';

import { getConfig } from '@/lib/config';
import { ok, err } from '@/lib/utils/result';

/* Passkeys are bound to the host of NEXT_PUBLIC_BASE_URL. */
export function getRelyingParty() {
  const [configError, config] = getConfig();
  if (configError) return err({ reason: 'Config' } as const);

  const url = new URL(config.NEXT_PUBLIC_BASE_URL);
  return ok({ rpName: 'SimPictures', rpID: url.hostname, origin: url.origin });
}
