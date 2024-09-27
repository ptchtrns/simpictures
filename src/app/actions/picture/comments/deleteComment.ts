"use server"

import logger from "@/lib/logger";
import { AuthCheck, checkAuth } from "../../auth/checkAuth";
import pgConnect from "@/lib/pgConnect";

export default async function deleteComment(commentId: number){
  const user: AuthCheck | null = await checkAuth();
  const client = await pgConnect()

  const result: any = {
    result: ""
  }

  try{
    if(!user || user.status === "unverified" || user.status === "blocked"){
      result.result = "Unauthorized to delete this comment"
      return result
    }
    const rightToDelete = (await client.query(`
        SELECT EXISTS (
          SELECT 1
          FROM comments
          WHERE user_id = $1 AND id = $2
        ) AS exists;
      `, [user?.id,commentId])).rows[0]["exists"]
    if(!rightToDelete){
      result.result = "Unauthorized to delete this comment"
      return result
    }
    await client.query(`
      DELETE FROM comment_likes WHERE comment_id = $1 OR comment_id IN (
        SELECT id FROM comments WHERE original_reply_to = $1
      );
      `, [commentId])
    await client.query(`
      UPDATE comments SET is_deleted = true, updated_at = null, content = '' WHERE id = $1 OR original_reply_to = $1
      `, [commentId])
    logger.info(`${user.username} | comment_deleted | comment_id ${commentId}`)
    result.result = "success"
    return result
  }catch(e){
    result.result = "Error deleting a comment: "+e
    console.log(result)
    return result
  }
}