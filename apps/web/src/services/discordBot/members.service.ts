import 'server-only';

import { selectUsernameByDiscordId } from '@/db/queries/userConnections';

export async function getConnectedUsername(
  discordUserId: string,
): Promise<string | null> {
  return selectUsernameByDiscordId(discordUserId);
}
