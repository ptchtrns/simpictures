import 'server-only';

import pool from '@/lib/db/pool';
import { ok, err } from '@/lib/utils/result';
import type { PartialPost, Post } from '@/app/types/data/blog';

export async function getBlogPosts(excludedUuid: string) {
  const { rows } = await pool.query<PartialPost>(
    `SELECT
        blog_posts.uuid,
        blog_posts.title,
        blog_posts.slug,
        blog_posts.created_at,
        CONCAT('https://dsnlhrsdkgpnq.cloudfront.net/', blog_posts.image_url) AS image_url,
        blog_posts.summary,
        users.username AS author_username,
        users.pfp AS author_pfp,
        users.pfp_preview_hash AS author_pfp_preview_hash,
        users.pfp_storage_version AS author_pfp_storage_version,
        COALESCE(
            (
                SELECT
                    JSON_AGG(
                        JSON_BUILD_OBJECT(
                            'name', c.name,
                            'display_name', c.display_name
                        )
                    )
                FROM
                    blog_post_categories_relations rel
                JOIN
                    blog_post_categories c ON rel.category_id = c.id
                WHERE
                    rel.post_id = blog_posts.id
            ), '[]'::json
        ) AS categories
    FROM
        blog_posts
    JOIN
        users ON blog_posts.user_id = users.id
    WHERE
        visibility = 'public'
        ${excludedUuid ? `AND blog_posts.uuid != $1` : ''}
    ORDER BY
        created_at DESC`,
    excludedUuid ? [excludedUuid] : [],
  );

  return ok(rows);
}

export async function getBlogPost(slug: string) {
  const { rows } = await pool.query<Post>(
    `SELECT
        blog_posts.uuid,
        blog_posts.title,
        blog_posts.slug,
        blog_posts.created_at,
        blog_posts.keywords,
        CONCAT('https://dsnlhrsdkgpnq.cloudfront.net/', blog_posts.image_url) AS image_url,
        blog_posts.summary,
        blog_posts.content,
        users.username AS author_username,
        users.pfp AS author_pfp,
        users.pfp_preview_hash AS author_pfp_preview_hash,
        users.pfp_storage_version AS author_pfp_storage_version,
        COALESCE(
            (
                SELECT
                    JSON_AGG(
                        JSON_BUILD_OBJECT(
                            'name', c.name,
                            'display_name', c.display_name
                        )
                    )
                FROM
                    blog_post_categories_relations rel
                JOIN
                    blog_post_categories c ON rel.category_id = c.id
                WHERE
                    rel.post_id = blog_posts.id
            ), '[]'::json
        ) AS categories
    FROM
        blog_posts
    JOIN
        users ON blog_posts.user_id = users.id
    WHERE
        slug = $1
    ORDER BY
        created_at DESC`,
    [slug],
  );

  if (!rows[0]) return err({ reason: 'PostNotFound' as const });
  return ok(rows[0]);
}
