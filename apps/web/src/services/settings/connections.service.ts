import 'server-only';

import pool from '@/lib/db/pool';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import { ok } from '@/lib/utils/result';
import type SessionUser from '@/types/SessionUser';

export async function deleteConnection(provider: string, user: SessionUser) {
  const existing = await pool.query<{ provider_user_id: string }>(
    `DELETE FROM user_connections WHERE user_id = $1 AND provider = $2
     RETURNING provider_user_id::text`,
    [user.id, provider],
  );

  if (provider === 'discord' && existing.rows[0]?.provider_user_id) {
    await sendDiscordMessage({
      type: 'discord_disconnect',
      discordUserId: existing.rows[0].provider_user_id,
    });
  }

  return ok(undefined);
}
