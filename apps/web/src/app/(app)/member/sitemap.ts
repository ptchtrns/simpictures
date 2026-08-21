import { MetadataRoute } from 'next';
import {
  selectUnbannedUserCount,
  selectUnbannedUsersInRange,
} from '@/db/queries/users';
import { getConfig } from '@/lib/config';

const BATCH_SIZE = 50000;

export async function generateSitemaps() {
  const totalUsers = await selectUnbannedUserCount();
  const numSitemaps = Math.ceil(totalUsers / BATCH_SIZE);
  return Array.from({ length: numSitemaps }, (_, index) => ({ id: index }));
}

export default async function sitemap(props: {
  id: Promise<string>;
}): Promise<MetadataRoute.Sitemap> {
  const id = await props.id;
  const offset = Number(id) * BATCH_SIZE;

  const [configError, config] = getConfig();
  if (configError) throw new Error('Missing config');

  const users = await selectUnbannedUsersInRange(offset, BATCH_SIZE);

  return users.map((user) => ({
    url: `${config.NEXT_PUBLIC_BASE_URL}/member/${user.username}`,
    lastModified: new Date(user.lastModified),
  }));
}
