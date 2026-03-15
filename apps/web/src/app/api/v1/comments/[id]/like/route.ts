import { getSessionUser } from "@/lib/services/auth/getSessionUser";
import sendNotification from "@/lib/services/notificationService";
import pgConnect from "@/lib/db/pgConnect";
import { NextRequest, NextResponse } from "next/server";
import { sessionUserIsActive } from "@/lib/services/auth/authPredicates";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const commentId = Number((await params).id); // Extract the `id` from the body

    // Validate the ID
    if (!commentId || typeof commentId !== "number") {
      return NextResponse.json(
        { error: "Invalid ID format. ID must be a number." },
        { status: 400 },
      );
    }

    const client = await pgConnect();
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized." },
        { status: 401 },
      );
    }

    if (!sessionUserIsActive(user)) {
      return NextResponse.json(
        { error: "Forbidden." },
        { status: 403 }
      );
    }

    let action: "removed" | "added" | null = null;

    const commentExists = (
      await client.query(
        `
        SELECT EXISTS (
            SELECT 1
            FROM comments
            WHERE id = $1 AND is_deleted = false
        ) AS exists;
        `,
        [commentId],
      )
    ).rows[0].exists;

    if (!commentExists) {
      return NextResponse.json({ error: "No such comment." }, { status: 404 });
    }

    const comment = (
      await client.query(
        `SELECT c.user_id, c.picture_id, c.content, u.username, u.pfp
         FROM comments c JOIN users u ON c.user_id = u.id WHERE c.id = $1`,
        [commentId],
      )
    ).rows[0];
    const picture = (
      await client.query(`SELECT image FROM pictures WHERE id = $1`, [
        comment.picture_id,
      ])
    ).rows[0];

    const likeExists = (
      await client.query(
        `
      SELECT EXISTS (
            SELECT 1
            FROM comment_likes
            WHERE comment_id = $1 AND user_id = $2
      ) AS exists;
    `,
        [commentId, user.id],
      )
    ).rows[0].exists;

    if (likeExists) {
      await client.query(
        `DELETE FROM comment_likes WHERE comment_id = $1 AND user_id = $2`,
        [commentId, user.id],
      );
      /* logger.info(
        `${user.username} | comment_like_added | picture_id ${commentId}`,
      ); */
      action = "removed";
    } else {
      await client.query(
        `INSERT INTO comment_likes (comment_id, user_id) VALUES ($1, $2)`,
        [commentId, user.id],
      );
      /* logger.info(
        `${user.username} | comment_like_added | picture_id ${commentId}`,
      ); */

      const currentCount = (
        await client.query(
          `
        SELECT COUNT(*)
        FROM comment_likes
        WHERE comment_id = $1
      `,
          [commentId],
        )
      ).rows[0]["count"];

      if (currentCount == 1) {
        // Notification will only be sent once
        await sendNotification({
          userId: comment.user_id,
          codename: "comment_like",
          instance: commentId,
          data: {
            panel: {
              text: "Someone liked your comment!",
              link: `/picture/${comment.picture_id}`,
              imageUrl: `https://d1ikoftgz8tdc3.cloudfront.net/${picture.image}.jpg`,
            },
            email: {
              imageUrl: `https://d1ikoftgz8tdc3.cloudfront.net/${picture.image}.jpg`,
              pictureUrl: `https://simpictures.com/picture/${comment.picture_id}`,
              commentAuthorUsername: comment.username,
              commentAuthorPfpUrl: comment.pfp,
              commentContent: comment.content,
            },
          },
        });
      }

      action = "added";
    }
    return NextResponse.json({ success: true, action }, { status: 200 });
  } catch (error: unknown) {
    console.error("Error highlighting a picture:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
