import { NextRequest, NextResponse } from "next/server";

import { pgComment } from "@/app/types/data/pgComment";
import pgConnect from "@/lib/db/pgConnect";
import { internal_checkAuth } from "@/lib/services/internalCheckAuth";
import { createErrorResponse, createResponse } from "@/lib/utils/createResponse";

const STEP = 2;

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const pictureId = Number(searchParams.get("picture_id"));
    const rawCursor = searchParams.get("cursor");
    // Parse cursor according to sortBy
    let cursor: number | null = null;
    if (rawCursor) {
      const parsed = parseInt(rawCursor, 10);
      if (isNaN(parsed)) {
        return NextResponse.json(createErrorResponse("Invalid cursor"), { status: 400 });
      }
      cursor = parsed;
    }
    const client = await pgConnect();
    const user = await internal_checkAuth();
    const values = [
      pictureId, // $1
      STEP + 1, // $2
      user?.id, // $3
      cursor // $4
    ];

    const query = `
      SELECT
        comment.id AS id,
        comment.created_at AS created_at,
        comment.updated_at AS updated_at,
        usr.username AS user_username,
        usr.id AS user_id,
        usr.pfp AS user_pfp,
        usr.pfp_preview_hash AS user_pfp_preview_hash,
        usr.status AS user_status,
        comment.is_reply AS is_reply,
        comment.content AS content,
        comment.is_deleted AS is_deleted,
        COALESCE(like_counts.like_count, 0) AS like_count,
        COALESCE(reply_counts.reply_count, 0) AS reply_count,
        EXISTS (
          SELECT 1
          FROM comment_likes
          WHERE
            comment_likes.comment_id = comment.id
            AND comment_likes.user_id = $3
        ) AS is_liked
      FROM comments AS comment
      LEFT JOIN users usr ON comment.user_id = usr.id
      LEFT JOIN (
        SELECT comment_id, COUNT(*) AS like_count
        FROM comment_likes
        GROUP BY comment_id
      ) AS like_counts ON comment.id = like_counts.comment_id
      LEFT JOIN (
        SELECT original_reply_to, COUNT(*) AS reply_count
        FROM comments
        GROUP BY original_reply_to
      ) AS reply_counts ON comment.id = reply_counts.original_reply_to
      WHERE
        comment.picture_id = $1
        AND comment.is_reply = false
        AND ($4::int IS NULL OR comment.id > $4)
      ORDER BY
        comment.is_deleted ASC,
        comment.id ASC
      LIMIT $2
    `;

    const comments: pgComment[] = (
      await client.query(query, values)
    ).rows;

    const hasMore = comments.length > STEP;
    if (hasMore) {
      comments.pop(); // remove the extra row
    }
    const lastRow = comments[comments.length - 1];
    const nextCursor = lastRow ? lastRow.id as number : undefined;

    // check user ban
    const updatedComments = comments.map((comment) => {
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
    return NextResponse.json(createResponse(updatedComments, nextCursor, hasMore));
  } catch (error) {
    console.error("Unexpected error", error);
    return NextResponse.json(createErrorResponse("Unexpected error"),
      { status: 500 },
    );
  }
}
