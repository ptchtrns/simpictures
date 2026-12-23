import { MetadataRoute } from 'next';
import { cacheLife } from 'next/cache';
import { selectBlogPosts } from '@/db/queries/blog';
import { absoluteUrl } from '@/lib/utils/pageMetadata';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  'use cache';
  cacheLife('hours');

  const articles = await selectBlogPosts();
  return [
    { url: absoluteUrl('/blog') },
    ...articles.map((article) => ({
      url: absoluteUrl(`/blog/${encodeURIComponent(article.slug)}`),
      lastModified: new Date(article.createdAt),
      images: [article.imageUrl],
    })),
  ];
}
