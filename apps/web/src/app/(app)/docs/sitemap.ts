import { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/utils/pageMetadata';

/* The home page and the pages with fixed content. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    '/',
    '/support',
    '/docs/about',
    '/docs/faq',
    '/docs/guidelines',
    '/docs/privacy',
    '/docs/terms',
    '/docs/cookies',
    '/docs/api',
  ].map((path) => ({ url: absoluteUrl(path) }));
}
