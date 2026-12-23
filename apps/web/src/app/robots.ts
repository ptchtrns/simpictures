import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/utils/pageMetadata';

/*
 * Pages kept out of search results are not disallowed, as crawlers have to
 * read their noindex.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}
