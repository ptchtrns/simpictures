'use server';

import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import pgConnect from '@/lib/db/pgConnect';
import discordLogger from '@/lib/services/discordLogger';

export default async function deleteComment(commentId: number) {
  const user = await getSessionUser();
  const client = await pgConnect();

  const result = {
    result: '',
  };

  try {
    if (!user || user.status === 'unverified' || user.status === 'banned') {
      result.result = 'Unauthorized to delete this comment';
      return result;
    }
    const commentRow = (
      await client.query(
        `SELECT picture_id, (user_id = $1) AS can_delete FROM comments WHERE id = $2`,
        [user?.id, commentId],
      )
    ).rows[0];
    const rightToDelete = commentRow?.can_delete;
    if (!rightToDelete) {
      result.result = 'Unauthorized to delete this comment';
      return result;
    }
    await client.query(
      `
      UPDATE comments SET is_deleted = true, updated_at = null, content = '' WHERE id = $1
      `,
      [commentId],
    );
    await discordLogger(
      'Comment deleted',
      `[${user.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${user.username}) deleted a comment on [picture](${process.env.NEXT_PUBLIC_BASE_URL}/picture/${commentRow.picture_id})`,
    );
    result.result = 'success';
    return result;
  } catch (e) {
    result.result = 'Error deleting a comment: ' + e;
    console.log(result);
    return result;
  }
}
