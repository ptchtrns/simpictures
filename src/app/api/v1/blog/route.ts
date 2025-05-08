import pgConnect from "@/lib/pgConnect";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
    const client = await pgConnect();
    const { searchParams } = new URL(req.url);
    const excludedUuid = searchParams.get("exclude");
    const { rows } = await client.query(
        `
        SELECT
            blog_posts.uuid,
            blog_posts.title,
            blog_posts.slug,
            blog_posts.created_at,
            CONCAT('https://dsnlhrsdkgpnq.cloudfront.net/', blog_posts.image_url) AS image_url,
            blog_posts.summary,
            users.username AS author_username,
            users.pfp AS author_pfp,
            users.pfp_preview_hash AS author_pfp_preview_hash,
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
        excludedUuid ? [excludedUuid] : []
    );
    return NextResponse.json(
        [ ...rows ]
    );
}