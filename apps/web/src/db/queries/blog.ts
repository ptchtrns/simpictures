import 'server-only';

import { and, eq, ne, sql } from 'drizzle-orm';

import type { BlogCategory, PartialPost, Post } from '@/app/types/data/blog';

import { db } from '../index';
import { blogPosts, users } from '../schema';

const CDN_BASE = sql.raw("'https://dsnlhrsdkgpnq.cloudfront.net/'");

const categoriesSql = sql<BlogCategory[]>`COALESCE(
  (
    SELECT JSON_AGG(JSON_BUILD_OBJECT('name', c.name, 'display_name', c.display_name))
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
      created_at: blogPosts.createdAt,
      keywords: blogPosts.keywords,
      image_url: sql<string>`CONCAT(${CDN_BASE}, ${blogPosts.imageUrl})`,
      summary: blogPosts.summary,
      content: blogPosts.content,
      author_username: users.username,
      author_pfp: users.pfp,
      author_pfp_preview_hash: users.pfpPreviewHash,
      author_pfp_storage_version: users.pfpStorageVersion,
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
      created_at: blogPosts.createdAt,
      keywords: blogPosts.keywords,
      image_url: sql<string>`CONCAT(${CDN_BASE}, ${blogPosts.imageUrl})`,
      summary: blogPosts.summary,
      author_username: users.username,
      author_pfp: users.pfp,
      author_pfp_preview_hash: users.pfpPreviewHash,
      author_pfp_storage_version: users.pfpStorageVersion,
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
