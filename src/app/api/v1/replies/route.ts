import { NextRequest, NextResponse } from "next/server";

import { pgComment } from "@/app/types/data/pgComment";
import pgConnect from "@/lib/db/pgConnect";
import { internal_checkAuth } from "@/lib/services/internalCheckAuth";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const commentId = Number(searchParams.get("comment_id"));
    const skip = Number(searchParams.get("skip")) || 0;
    const limit = Number(searchParams.get("limit")) || 10;
    const client = await pgConnect();
    const user = await internal_checkAuth();
    const replies: pgComment[] = (
      await client.query(
        `
      SELECT
        comment.id AS id,
        comment.created_at AS created_at,
        comment.updated_at AS updated_at,
        usr.username AS user_username,
        usr.id AS user_id,
        usr.pfp AS user_pfp,
        usr.status AS user_status,
        comment.is_reply AS is_reply,
        comment.content AS content,
        comment.is_deleted AS is_deleted,
        COALESCE(like_counts.like_count, 0) AS like_count,
        EXISTS (
          SELECT 1
          FROM comment_likes
          WHERE comment_likes.comment_id = comment.id AND comment_likes.user_id = $4
        ) AS is_liked
      FROM comments AS comment
      LEFT JOIN users usr ON comment.user_id = usr.id
      LEFT JOIN (
          SELECT comment_id, COUNT(*) AS like_count
          FROM comment_likes
          GROUP BY comment_id
        ) AS like_counts ON comment.id = like_counts.comment_id
      WHERE original_reply_to = $1 AND is_reply = true
      ORDER BY comment.created_at ASC
      OFFSET $2
      LIMIT $3
    `,
        [commentId, skip, limit, user?.id],
      )
    ).rows;
    const more: boolean = (
      await client.query(
        `
      SELECT (SELECT COUNT(*)
        FROM comments
        WHERE original_reply_to = $1 AND is_reply = true) - $2 > $3 AS more;
    `,
        [commentId, skip, limit],
      )
    ).rows[0]["more"];
    // check user ban
    const updatedReplies = replies.map((comment) => {
      if (comment.user_status === "banned") {
        return {
          ...comment,
          user_username: "banned",
          user_pfp: null,
          user_pfp_preview_hash: null,
        };
      }
      return comment;
    });
    return NextResponse.json({ replies: updatedReplies, more });
  } catch (error) {
    console.error("Error fetching comments:", error);
    return NextResponse.json(
      { error: "Error fetching comments" },
      { status: 500 },
    );
  }
}
