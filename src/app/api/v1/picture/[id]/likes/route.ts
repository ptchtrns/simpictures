import { internal_checkAuth } from "@/lib/services/internalCheckAuth";
import logger from "@/lib/services/logger";
import sendNotification from "@/lib/services/notificationsControl";
import pgConnect from "@/lib/db/pgConnect";
import { NextRequest, NextResponse } from "next/server";
import { createErrorResponse, createResponse } from "@/lib/utils/createResponse";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const pictureId = Number((await params).id); // Extract the `id` from the body

    // Validate the ID
    if (!pictureId || typeof pictureId !== "number") {
      return NextResponse.json(
        createErrorResponse("Invalid ID."),
        { status: 400 },
      );
    }

    const client = await pgConnect();
    const user = await internal_checkAuth();

    if (!user) {
      return NextResponse.json(
        createErrorResponse("Not authenticated."),
        { status: 403 },
      );
    }

    if (user.status === "banned" || user.status === "unverified") {
      return NextResponse.json(createErrorResponse("Unauthorized."), { status: 403 });
    }

    const picture = (
      await client.query(`SELECT image, user_id FROM pictures WHERE id = $1`, [
        pictureId,
      ])
    ).rows[0];

    if (!picture) {
      return NextResponse.json(createErrorResponse("No picture with id found"), { status: 404 });
    }

    const likedUsers = (
      await client.query(
        `
      SELECT users.id,
        users.username,
        users.pfp,
        users.pfp_preview_hash
      FROM picture_likes
      JOIN users ON users.id = picture_likes.user_id
      WHERE picture_likes.picture_id = $1
      ORDER BY picture_likes.created_at DESC;
      `,
        [pictureId],
      )
    ).rows;
    return NextResponse.json(createResponse(likedUsers));
  } catch (error: unknown) {
    console.error("Unexpected error:", error);
    return NextResponse.json(
      createErrorResponse("Internal Server Error"),
      { status: 500 },
    );
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const pictureId = Number((await params).id); // Extract the `id` from the body

    // Validate the ID
    if (!pictureId || typeof pictureId !== "number") {
      return NextResponse.json(
        createErrorResponse("Invalid ID."),
        { status: 400 },
      );
    }

    const client = await pgConnect();
    const user = await internal_checkAuth();

    if (!user) {
      return NextResponse.json(
        createErrorResponse("Not authenticated."),
        { status: 403 },
      );
    }

    if (user.status === "banned" || user.status === "unverified") {
      return NextResponse.json(createErrorResponse("Unauthorized."), { status: 403 });
    }

    const picture = (
      await client.query(`SELECT image, user_id FROM pictures WHERE id = $1`, [
        pictureId,
      ])
    ).rows[0];

    if (!picture) {
      return NextResponse.json(createErrorResponse("No picture with id found"), { status: 404 });
    }

    const res = await client.query(
      `
        SELECT EXISTS (
            SELECT 1
            FROM picture_likes
            WHERE picture_id = $1 AND user_id = $2
        ) AS exists;
    `,
      [pictureId, user.id],
    );
    const exists = res.rows[0].exists;

    if (!exists) {
      await client.query(
        `INSERT INTO picture_likes (picture_id, user_id) VALUES ($1, $2)`,
        [pictureId, user.id],
      );
      logger.info(
        `${user.username} | picture_like_added | picture_id ${pictureId}`,
      );
    }
    
    const currentCount = (
      await client.query(
        `
      SELECT COUNT(*)
      FROM picture_likes
      WHERE picture_id = $1
      `,
        [pictureId],
      )
    ).rows[0]["count"];

    if (
      currentCount == 5
    ) {
      const notificationExists = (
        await client.query(
          `
          SELECT EXISTS (
              SELECT 1
              FROM notifications
              WHERE instance = $1 AND codename = $2
          ) AS exists;
          `,
          [pictureId, "picture_like_5"],
        )
      ).rows[0]["exists"];
      if(!notificationExists){
        await sendNotification(
          picture.user_id,
          `/picture/${pictureId}`,
          pictureId,
          "Your picture got 5 likes!",
          "picture_like_5",
          `https://d1ikoftgz8tdc3.cloudfront.net/${picture.image}.jpg`,
        );
      }
    } else if (currentCount == 15) {
      const notificationExists = (
        await client.query(
          `
          SELECT EXISTS (
              SELECT 1
              FROM notifications
              WHERE instance = $1 AND codename = $2
          ) AS exists;
          `,
          [pictureId, "picture_like_5"],
        )
      ).rows[0]["exists"];
      if(!notificationExists){
        await sendNotification(
          picture.user_id,
          `/picture/${pictureId}`,
          pictureId,
          "Your picture got 15 likes!",
          "picture_like_15",
          `https://d1ikoftgz8tdc3.cloudfront.net/${picture.image}.jpg`,
        );
      }
    }
    return NextResponse.json(createResponse());
  } catch (error: unknown) {
    console.error("Unexpected error:", error);
    return NextResponse.json(
      createErrorResponse("Internal Server Error"),
      { status: 500 },
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const pictureId = Number((await params).id); // Extract the `id` from the body

    // Validate the ID
    if (!pictureId || typeof pictureId !== "number") {
      return NextResponse.json(
        createErrorResponse("Invalid ID."),
        { status: 400 },
      );
    }

    const client = await pgConnect();
    const user = await internal_checkAuth();

    if (!user) {
      return NextResponse.json(
        createErrorResponse("Not authenticated."),
        { status: 403 },
      );
    }

    if (user.status === "banned" || user.status === "unverified") {
      return NextResponse.json(createErrorResponse("Unauthorized."), { status: 403 });
    }

    const picture = (
      await client.query(`SELECT image, user_id FROM pictures WHERE id = $1`, [
        pictureId,
      ])
    ).rows[0];

    if (!picture) {
      return NextResponse.json(createErrorResponse("No picture with id found"), { status: 404 });
    }

    const res = await client.query(
      `
        SELECT EXISTS (
            SELECT 1
            FROM picture_likes
            WHERE picture_id = $1 AND user_id = $2
        ) AS exists;
    `,
      [pictureId, user.id],
    );
    const exists = res.rows[0].exists;

    if (exists) {
      await client.query(
        `DELETE FROM picture_likes WHERE picture_id = $1 AND user_id = $2`,
        [pictureId, user.id],
      );
      logger.info(
        `${user.username} | picture_like_removed | picture_id ${pictureId}`,
      );
    }
    return NextResponse.json(createResponse());
  } catch (error: unknown) {
    console.error("Unexpected error:", error);
    return NextResponse.json(
      createErrorResponse("Internal Server Error"),
      { status: 500 },
    );
  }
}
