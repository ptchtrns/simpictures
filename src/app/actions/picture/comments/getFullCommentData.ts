"use server"

import { pgComment } from "@/app/types/data/pgComment";
import pgConnect from "@/lib/pgConnect";
import { checkAuth } from "../../auth/checkAuth";

export async function getFullCommentData(picture_id: number, skip: number, limit: number){
  const client = await pgConnect()
  const user = await checkAuth();
  const comments: pgComment[] = (await client.query(`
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
        WHERE comment_likes.comment_id = comment.id AND comment_likes.user_id = $4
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
    WHERE picture_id = $1 AND is_reply = false
    ORDER BY comment.is_deleted ASC, comment.created_at DESC
    OFFSET $2
    LIMIT $3
  `, [picture_id,skip,limit,user?.id,])).rows
  const more: boolean = (await client.query(`
    SELECT (SELECT COUNT(*)
      FROM comments
      WHERE picture_id = $1 AND is_reply = false) - $2 > $3 AS more;
  `, [picture_id,skip,limit,])).rows[0]["more"];
  // check user ban
  const updatedComments = comments.map(comment => {
    if (comment.user_status === "banned") {
      return { ...comment, user_username: "banned", user_pfp: null, user_pfp_preview_hash: null };
    }
    return comment;
  });
  return JSON.stringify({comments: updatedComments, more})
}

/**
 * it returns all replies to a comments, as well as replies to replies (in other words, nested comments)
 * @param comment_id 
 * @returns 
 */
export async function getFullRepliesData(comment_id: number, skip: number, limit: number){
  const client = await pgConnect()
  const user = await checkAuth();
  const replies: pgComment[] = (await client.query(`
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
  `, [comment_id,skip,limit,user?.id,])).rows
  const more: boolean = (await client.query(`
    SELECT (SELECT COUNT(*)
      FROM comments
      WHERE original_reply_to = $1 AND is_reply = true) - $2 > $3 AS more;
  `, [comment_id,skip,limit,])).rows[0]["more"];
  // check user ban
  const updatedReplies = replies.map(comment => {
    if (comment.user_status === "banned") {
      return { ...comment, user_username: "banned", user_pfp: null, user_pfp_preview_hash: null };
    }
    return comment;
  });
  return JSON.stringify({replies: updatedReplies, more})
}