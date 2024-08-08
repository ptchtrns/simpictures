"use server"

import { AuthCheck, checkAuth } from "../../auth/checkAuth";
import pgConnect from "@/lib/pgConnect";

export default async function deleteComment(commentId: number){
  const user: AuthCheck | null = await checkAuth();
  const client = await pgConnect()

  let result: any = {
    result: ""
  }

  try{
    const rightToDelete = (await client.query(`
        SELECT EXISTS (
          SELECT 1
          FROM comments
          WHERE user_id = $1 AND id = $2
        ) AS exists;
      `, [user?.id,commentId])).rows[0]["exists"]
    if(!rightToDelete){
      result.result = "Unauthorized to delete this comment"
      console.log(result)
      return result
    }
    await client.query(`
      DELETE FROM comment_likes WHERE comment_id = $1;
      `, [commentId])
    await client.query(`
      UPDATE comments SET is_deleted = true, updated_at = null, content = '' WHERE id = $1 OR original_reply_to = $1
      `, [commentId])
    result.result = "success"
    console.log(result)
    return result
  }catch(e){
    result.result = "Error deleting a comment: "+e
    console.log(result)
    return result
  }
}