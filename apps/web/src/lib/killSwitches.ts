import 'server-only';

import { createClient } from '@vercel/global-config';
import { getIntegration } from '@/lib/config';

type KillSwitch =
  'sign_in_temporarily_disabled' | 'sign_up_temporarily_disabled';

/*
 * Kill switches live in Vercel Edge Config so they flip without a deploy.
 * Without Edge Config (development only) every switch reads as off. Where it
 * is configured a failed read still throws, so the routes stay fail-closed.
 */
export async function isKillSwitchOn(name: KillSwitch): Promise<boolean> {
  const [configError, edgeConfig] = getIntegration('edgeConfig');
  if (configError) return false;
  return (
    (await createClient(edgeConfig.EDGE_CONFIG).get<boolean>(name)) === true
  );
}
