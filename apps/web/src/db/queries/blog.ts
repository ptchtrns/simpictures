import 'server-only';

import { and, eq, ne, sql } from 'drizzle-orm';

import type { BlogCategory, PartialPost, Post } from '@/types/data/blog';

import { db } from '../index';
import { blogPosts, users } from '../schema';

const CDN_BASE = sql.raw("'https://dsnlhrsdkgpnq.cloudfront.net/'");

const categoriesSql = sql<BlogCategory[]>`COALESCE(
  (
    SELECT JSON_AGG(JSON_BUILD_OBJECT('name', c.name, 'displayName', c.display_name))
    FROM blog_post_categories_relations rel
    JOIN blog_post_categories c ON rel.category_id = c.id
    WHERE rel.post_id = ${blogPosts.id}
  ),
  '[]'::json
)`;

export async function selectBlogPost(slug: string): Promise<Post | null> {
  const result = await db
    .select({
      uuid: blogPosts.uuid,
      title: blogPosts.title,
      slug: blogPosts.slug,
      createdAt: blogPosts.createdAt,
      keywords: blogPosts.keywords,
      imageUrl: sql<string>`CONCAT(${CDN_BASE}, ${blogPosts.imageUrl})`,
      summary: blogPosts.summary,
      content: blogPosts.content,
      authorUsername: users.username,
      authorPfp: users.pfp,
      authorPfpPreviewHash: users.pfpPreviewHash,
      authorPfpStorageVersion: users.pfpStorageVersion,
      categories: categoriesSql,
    })
    .from(blogPosts)
    .innerJoin(users, eq(blogPosts.userId, users.id))
    .where(eq(blogPosts.slug, slug))
    .limit(1);

  return (result[0] as Post) ?? null;
}

export async function selectBlogPosts(
  excludedUuid?: string,
): Promise<PartialPost[]> {
  const result = await db
    .select({
      uuid: blogPosts.uuid,
      title: blogPosts.title,
      slug: blogPosts.slug,
      createdAt: blogPosts.createdAt,
      keywords: blogPosts.keywords,
      imageUrl: sql<string>`CONCAT(${CDN_BASE}, ${blogPosts.imageUrl})`,
      summary: blogPosts.summary,
      authorUsername: users.username,
      authorPfp: users.pfp,
      authorPfpPreviewHash: users.pfpPreviewHash,
      authorPfpStorageVersion: users.pfpStorageVersion,
      categories: categoriesSql,
    })
    .from(blogPosts)
    .innerJoin(users, eq(blogPosts.userId, users.id))
    .where(
      excludedUuid
        ? and(
            eq(blogPosts.visibility, 'public'),
            ne(blogPosts.uuid, excludedUuid),
          )
        : eq(blogPosts.visibility, 'public'),
    )
    .orderBy(sql`${blogPosts.createdAt} DESC`);

  return result as PartialPost[];
}
