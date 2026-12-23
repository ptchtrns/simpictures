import { cacheLife } from 'next/cache';
import { selectAcceptedPictureCount } from '@/db/queries/pictures';
import { selectIndexableMemberCount } from '@/db/queries/users';
import { absoluteUrl } from '@/lib/utils/pageMetadata';
import { sitemapIds } from '@/lib/utils/sitemapBatches';

/* Index of the sitemaps, which sit next to the pages they list. */
const sitemapIndex = async () => {
  'use cache';
  cacheLife('hours');

  const [pictureCount, memberCount] = await Promise.all([
    selectAcceptedPictureCount(),
    selectIndexableMemberCount(),
  ]);
  const sitemaps = [
    '/docs/sitemap.xml',
    '/blog/sitemap.xml',
    '/data/sitemap.xml',
    ...sitemapIds(pictureCount).map(({ id }) => `/picture/sitemap/${id}.xml`),
    ...sitemapIds(memberCount).map(({ id }) => `/member/sitemap/${id}.xml`),
  ];
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...sitemaps.map(
      (path) => `<sitemap><loc>${absoluteUrl(path)}</loc></sitemap>`,
    ),
    '</sitemapindex>',
  ].join('\n');
};

export async function GET() {
  return new Response(await sitemapIndex(), {
    headers: { 'Content-Type': 'application/xml' },
  });
}
