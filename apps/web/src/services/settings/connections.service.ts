import 'server-only';

import { PATREON_TIER_ROLES } from '@simpictures/shared';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import { ok, err } from '@/lib/utils/result';
import type { SessionUserRow } from '@/db/queries/sessions';
import { deleteUserConnection } from '@/db/queries/userConnections';
import { deleteUserRole, selectUserPasswordById } from '@/db/queries/users';

export async function deleteConnection(provider: string, user: SessionUserRow) {
  // Google may be the only way into an account without a password.
  if (provider === 'google' && !(await selectUserPasswordById(user.id)))
    return err({ reason: 'NoPassword' as const });

  const existing = await deleteUserConnection(user.id, provider);

  if (provider === 'discord' && existing?.providerUserId) {
    await sendDiscordMessage({
      type: 'discord_disconnect',
      discordUserId: existing.providerUserId,
    });
  }

  // Unlinking Patreon drops the tier roles it was funding; other roles stay.
  if (provider === 'patreon') {
    for (const role of PATREON_TIER_ROLES) await deleteUserRole(user.id, role);
  }

  return ok(undefined);
}
