"use server"

import { z, ZodError } from "zod";
import { checkAuth } from "../../auth/checkAuth";
import mongoose from "mongoose";
import pgConnect from "@/lib/pgConnect";
import { pgComment } from "@/app/types/data/pgComment";
import logger from "@/lib/logger";

export default async function createEditComment(prevState: any, formData: FormData){
  const client = await pgConnect()
  const comment: string = formData.get("comment") as string;
  const pictureId: number = Number(formData.get("picture_id"));
  const replyId: number = Number(formData.get("reply_to_id"));
  const editId: number = Number(formData.get("edit_id"));

  const user = await checkAuth();


  const result: any = {
    comment: {},
    result: ""
  }

  if(!user || (user.status === "unverified" || user.status === "blocked")){
    result.result = "User not verified"
    return result
  }

  const Data = z.object({
    comment: z.string().min(2, {message: "Comment should be at least two characters long"}).max(500, { message: "Comment must be 500 or less characters long" }),
    pictureId: z.number(),
    replyId: z.number(), // not always required
    editId: z.number() // not always required
  });

  try {
    Data.parse({
      comment: comment,
      pictureId: pictureId,
      replyId: replyId, // not always required
      editId: editId // not always required
    })

    // If validation succeeds, set the result to "success"
    result.result = "success";
  } catch (error) {
    console.log(error)
    if (error instanceof ZodError) {
      // Handle validation errors
      /**
       * Error handling should be reworked here i guess
       */
      error.errors.forEach((err) => {
        const field = err.path[0];
        result[field] = err.message;
      });
      result.result = result.comment; // return an error text, if an error is in the comment
      return result
    } else {
      result.result = "An unexpected error occurred during validation.";
      return result
    }
  }

  try{
    let newComment: pgComment | null // null because comment can be absent from the database when edited
    if(editId){
      const checkUserRights = (await client.query(`
        SELECT EXISTS (
            SELECT 1
            FROM comments
            WHERE user_id = $1 AND id = $2
          ) AS exists;
       `, [user.id,editId])).rows[0]["exists"]
      if(checkUserRights){
        newComment = (await client.query(`
          WITH updated_comment AS (
            UPDATE comments SET updated_at = $1, content = $2 WHERE id = $3
            RETURNING id, created_at, user_id, reply_to, original_reply_to, content, updated_at, is_deleted
          )
          SELECT 
            uc.id,
            uc.created_at,
            usr.username AS user_username,
            usr.pfp AS user_pfp,
            uc.reply_to,
            uc.original_reply_to,
            uc.content,
            uc.updated_at,
            uc.is_deleted,
            0 AS like_count
          FROM updated_comment uc
          JOIN users usr ON uc.user_id = usr.id;
        `, [new Date(),comment,editId,])).rows[0]
        logger.info(`${user.username} | comment_edited | picture_id ${pictureId}`)
      }else{
        result.result = "Unauthorized to edit this comment"
        return result
      }
    }else{
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const count = (await client.query(`
        SELECT COUNT(*)
        FROM comments
        WHERE user_id = $1
        AND created_at >= $2
        AND created_at <= NOW();
        `, [user.id,startOfDay])).rows[0]["count"]
      
      if(count >= 10) {
        result.result = "Please try again later"
        return result
      }

      const replyToCheck = replyId ? (await client.query(`
        SELECT COUNT(*)
        FROM comments
        WHERE id = $1 AND is_deleted = FALSE
        `, [replyId])).rows[0]["count"] != 0 : true
      
      if(!replyToCheck){
        result.result = "Comment you are trying to reply to doesn't exist"
        return result
      }
      
      newComment = (await client.query(`
        WITH RECURSIVE find_original AS (
          SELECT id, reply_to
          FROM comments
          WHERE id = $3
          UNION ALL
          SELECT c.id, c.reply_to
          FROM comments c
          JOIN find_original fo ON c.id = fo.reply_to
          WHERE fo.reply_to IS NOT NULL
        ),
        inserted_comment AS (
          INSERT INTO comments (user_id, picture_id, reply_to, original_reply_to, content, updated_at, is_deleted, is_reply)
          VALUES ($1, $2, $3,
                  CASE WHEN $3 IS NULL THEN NULL
                      ELSE (SELECT id FROM find_original WHERE reply_to IS NULL LIMIT 1)
                  END,
                  $4, $5, $6,
                  CASE WHEN $3 IS NULL THEN FALSE
                      ELSE TRUE
                  END)
          RETURNING id, created_at, user_id, reply_to, original_reply_to, content, updated_at, is_deleted
        )
        SELECT 
          ic.id,
          ic.created_at,
          usr.username AS user_username,
          usr.pfp AS user_pfp,
          ic.reply_to,
          ic.original_reply_to,
          ic.content,
          ic.updated_at,
          ic.is_deleted,
          0 AS like_count
        FROM inserted_comment ic
        JOIN users usr ON ic.user_id = usr.id;
        `, [user.id, pictureId, replyId || null, comment, null, false])).rows[0]
    }
    logger.info(`${user.username} | comment_created | picture_id ${pictureId}`)
    result.comment = newComment;
    result.result = "success"
    return result
  } catch (e) {
    result.result = "Error creating a new comment"
    console.log(e)
    return result
  }
}