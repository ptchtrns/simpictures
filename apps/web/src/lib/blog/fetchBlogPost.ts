import 'server-only';

import { Post } from '@/app/types/data/blog';
import pgConnect from '@/lib/db/pgConnect';

export default async function fetchBlogPost(
  slug: string,
): Promise<Post | null> {
  const client = await pgConnect();
  const { rows } = await client.query(
    `
        SELECT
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

  return rows[0] || null;
}
