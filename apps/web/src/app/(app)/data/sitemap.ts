import { MetadataRoute } from 'next';
import { cacheLife } from 'next/cache';
import { addonTabs, airlineTabs } from '@/components/feature/data/DataLayout';
import { absoluteUrl } from '@/lib/utils/pageMetadata';
import { getIndexablePaths } from '@/services/data/data.service';

/* The data pages and every entry page. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  'use cache';
  cacheLife('hours');

  const tabs = [...addonTabs, ...airlineTabs].map(({ href }) => href);
  return [...tabs, ...(await getIndexablePaths())].map((path) => ({
    url: absoluteUrl(path),
  }));
}
