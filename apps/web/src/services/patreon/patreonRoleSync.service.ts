import 'server-only';

import { PATREON_TIER_ROLES } from '@simpictures/shared';
import { getIntegration } from '@/lib/config';
import { resolvePatreonTierRole } from '@/lib/patreon/tiers';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import {
  selectUserIdByPatreonId,
  selectUserConnections,
} from '@/db/queries/userConnections';
import {
  deleteUserRole,
  insertUserRole,
  selectUserRoles,
} from '@/db/queries/users';

/*
 * Grants or revokes the local Patreon tier role from a Patreon member/user
 * id and their currently-entitled tier ids. Shared by the OAuth callback
 * (immediate sync on link) and the webhook handler (ongoing membership
 * changes), so the tier-resolution logic lives in exactly one place.
 *
 * A no-op when the Patreon account isn't linked to a local user yet — the
 * pledge is picked up once they connect, same as an unlinked Discord join.
 */
export async function syncPatreonRoles(
  patreonUserId: string,
  tierIds: string[],
): Promise<void> {
  const [configError, patreon] = getIntegration('patreon');
  if (configError) return;

  const userId = await selectUserIdByPatreonId(patreonUserId);
  if (!userId) return;

  const desiredRole = resolvePatreonTierRole(tierIds, patreon);
  const currentRoles = await selectUserRoles(userId);
  const currentTierRole = PATREON_TIER_ROLES.find((role) =>
    currentRoles.includes(role),
  );

  if (currentTierRole === desiredRole) return;

  for (const role of PATREON_TIER_ROLES) {
    if (role === desiredRole) await insertUserRole(userId, role, null);
    else if (currentRoles.includes(role)) await deleteUserRole(userId, role);
  }

  const connections = await selectUserConnections(userId);
  const discordUserId = connections.find(
    (connection) => connection.provider === 'discord',
  )?.providerUserId;
  if (!discordUserId) return;

  await sendDiscordMessage(
    desiredRole
      ? { type: 'patreon_supporter_grant', discordUserId }
      : { type: 'patreon_supporter_revoke', discordUserId },
  );
}
