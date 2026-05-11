import { db } from '../db/database';

export async function getConnectedUsername(
  discordUserId: string,
): Promise<string | null> {
  const row = await db.queryOne<{ username: string }>(
    `SELECT u.username
     FROM user_connections uc
     JOIN users u ON u.id = uc.user_id
     WHERE uc.provider = 'discord' AND uc.provider_user_id = $1`,
    [discordUserId],
  );
  return row?.username ?? null;
}
