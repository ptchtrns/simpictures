import { MetadataRoute } from 'next';
import { cacheLife } from 'next/cache';
import {
  selectIndexableMemberCount,
  selectIndexableMembersInRange,
} from '@/db/queries/users';
import { absoluteUrl } from '@/lib/utils/pageMetadata';
import { SITEMAP_SIZE, sitemapIds } from '@/lib/utils/sitemapBatches';

export async function generateSitemaps() {
  return sitemapIds(await selectIndexableMemberCount());
}

const memberEntries = async (id: number): Promise<MetadataRoute.Sitemap> => {
  'use cache';
  cacheLife('hours');

  const members = await selectIndexableMembersInRange(
    id * SITEMAP_SIZE,
    SITEMAP_SIZE,
  );
  return members.map((member) => ({
    url: absoluteUrl(`/member/${encodeURIComponent(member.username)}`),
    lastModified: new Date(member.lastModified),
  }));
};

export default async function sitemap(props: { id: Promise<string> }) {
  return await memberEntries(Number(await props.id));
}
