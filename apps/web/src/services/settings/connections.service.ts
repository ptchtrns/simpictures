import 'server-only';

import { sendDiscordMessage } from '@/services/discordSqs.service';
import { ok } from '@/lib/utils/result';
import type SessionUser from '@/types/SessionUser';
import { deleteUserConnection } from '@/db/queries/userConnections';

export async function deleteConnection(provider: string, user: SessionUser) {
  const existing = await deleteUserConnection(user.id, provider);

  if (provider === 'discord' && existing?.providerUserId) {
    await sendDiscordMessage({
      type: 'discord_disconnect',
      discordUserId: existing.providerUserId,
    });
  }

  return ok(undefined);
}
