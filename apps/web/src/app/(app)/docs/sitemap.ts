import { MetadataRoute } from 'next';
import { RECAP_YEARS, recapPath } from '@/lib/constants/recap';
import { absoluteUrl } from '@/lib/utils/pageMetadata';

/* The home page, the yearly recaps and the pages with fixed content. */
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
    ...RECAP_YEARS.map(recapPath),
  ].map((path) => ({ url: absoluteUrl(path) }));
}
