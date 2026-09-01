import 'server-only';

import { PATREON_TIER_ROLES } from '@simpictures/shared';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import { ok } from '@/lib/utils/result';
import type { SessionUserRow } from '@/db/queries/sessions';
import { deleteUserConnection } from '@/db/queries/userConnections';
import { deleteUserRole } from '@/db/queries/users';

export async function deleteConnection(provider: string, user: SessionUserRow) {
  const existing = await deleteUserConnection(user.id, provider);

  if (provider === 'discord' && existing?.providerUserId) {
    await sendDiscordMessage({
      type: 'discord_disconnect',
      discordUserId: existing.providerUserId,
    });
  }

  // Unlinking Patreon drops whatever it was funding — 'good_uploader' is
  // unrelated and stays untouched.
  if (provider === 'patreon') {
    for (const role of PATREON_TIER_ROLES) await deleteUserRole(user.id, role);
  }

  return ok(undefined);
}
