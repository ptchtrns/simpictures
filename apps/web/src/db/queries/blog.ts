import 'server-only';

import { and, eq, ne, sql } from 'drizzle-orm';

import { db } from '../index';
import { blogPosts, users } from '../schema';

const BLOG_CDN_BASE = sql.raw("'https://cdn.simpictures.com/blog/'");

export type BlogCategory = {
  name: string;
  displayName: string;
};

const categoriesSql = sql<BlogCategory[]>`COALESCE(
  (
    SELECT JSON_AGG(JSON_BUILD_OBJECT('name', c.name, 'displayName', c.display_name))
    FROM blog_post_categories_relations rel
    JOIN blog_post_categories c ON rel.category_id = c.id
    WHERE rel.post_id = ${blogPosts.id}
  ),
  '[]'::json
)`;

export async function selectBlogPost(slug: string) {
  const result = await db
    .select({
      uuid: blogPosts.uuid,
      title: blogPosts.title,
      slug: blogPosts.slug,
      createdAt: blogPosts.createdAt,
      keywords: blogPosts.keywords,
      imageUrl: sql<string>`CONCAT(${BLOG_CDN_BASE}, ${blogPosts.imageUrl})`,
      summary: blogPosts.summary,
      content: blogPosts.content,
      visibility: blogPosts.visibility,
      authorUsername: users.username,
      authorPfp: users.pfp,
      authorPfpPreviewHash: users.pfpPreviewHash,
      authorPfpStorageVersion: sql<1 | 2>`${users.pfpStorageVersion}`,
      categories: categoriesSql,
    })
    .from(blogPosts)
    .innerJoin(users, eq(blogPosts.userId, users.id))
    .where(eq(blogPosts.slug, slug))
    .limit(1);

  return result[0] ?? null;
}

export type PostRow = NonNullable<Awaited<ReturnType<typeof selectBlogPost>>>;

export async function selectBlogPosts(excludedUuid?: string) {
  return await db
    .select({
      uuid: blogPosts.uuid,
      title: blogPosts.title,
      slug: blogPosts.slug,
      createdAt: blogPosts.createdAt,
      keywords: blogPosts.keywords,
      imageUrl: sql<string>`CONCAT(${BLOG_CDN_BASE}, ${blogPosts.imageUrl})`,
      summary: blogPosts.summary,
      authorUsername: users.username,
      authorPfp: users.pfp,
      authorPfpPreviewHash: users.pfpPreviewHash,
      authorPfpStorageVersion: sql<1 | 2>`${users.pfpStorageVersion}`,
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
}

export type PartialPostRow = Awaited<
  ReturnType<typeof selectBlogPosts>
>[number];
