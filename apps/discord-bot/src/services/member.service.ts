import { apiGet } from '../api/client';

export async function getConnectedUsername(
  discordUserId: string,
): Promise<string | null> {
  const data = await apiGet<{ username: string | null }>(
    `/api/v1/discord/members/${discordUserId}`,
  );
  return data?.username ?? null;
}
