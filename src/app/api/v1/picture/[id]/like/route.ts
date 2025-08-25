import { internal_checkAuth } from "@/lib/internalCheckAuth";
import logger from "@/lib/logger";
import sendNotification from "@/lib/notificationsControl";
import pgConnect from "@/lib/pgConnect";
import { NextRequest, NextResponse } from "next/server";

// eslint-disable-next-line no-unused-vars
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const pictureId = Number((await params).id); // Extract the `id` from the body

    // Validate the ID
    if (!pictureId || typeof pictureId !== "number") {
      return NextResponse.json(
        { error: "Invalid ID format. ID must be a number." },
        { status: 400 }
      );
    }

    const client = await pgConnect();
    const user = await internal_checkAuth();

    if (!user) {
        return NextResponse.json(
            { error: "Not authenticated." },
            { status: 403 }
        );
    }

    if (user.status === "banned" || user.status === "unverified") {
        return NextResponse.json(
            { error: "Unauthorized." },
            { status: 403 }
        );
    }

    const picture = (
        await client.query(`SELECT image, user_id FROM pictures WHERE id = $1`, [
        pictureId,
        ])
    ).rows[0];

    if (!picture) {
        return NextResponse.json(
            { error: "No such picture." },
            { status: 404 }
        );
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

    let action: "removed" | "added" | null = null;

    if (exists) {
        await client.query(
        `DELETE FROM picture_likes WHERE picture_id = $1 AND user_id = $2`,
        [pictureId, user.id],
        );
        logger.info(
        `${user.username} | picture_like_removed | picture_id ${pictureId}`,
        );
        action = "removed";
    } else {
        await client.query(
        `INSERT INTO picture_likes (picture_id, user_id) VALUES ($1, $2)`,
        [pictureId, user.id],
        );
        logger.info(
        `${user.username} | picture_like_added | picture_id ${pictureId}`,
        );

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
        currentCount == 5 &&
        !(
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
        ).rows[0]["exists"]
        ) {
        await sendNotification(
            picture.user_id,
            `/picture/${pictureId}`,
            pictureId,
            "Your picture got 5 likes!",
            "picture_like_5",
            `https://d1ikoftgz8tdc3.cloudfront.net/${picture.image}.jpg`,
        );
        } else if (
        currentCount == 15 &&
        !(
            await client.query(
            `
        SELECT EXISTS (
            SELECT 1
            FROM notifications
            WHERE instance = $1 AND codename = $2
        ) AS exists;
        `,
            [pictureId, "picture_like_15"],
            )
        ).rows[0]["exists"]
        ) {
        await sendNotification(
            picture.user_id,
            `/picture/${pictureId}`,
            pictureId,
            "Your picture got 15 likes!",
            "picture_like_15",
            `https://d1ikoftgz8tdc3.cloudfront.net/${picture.image}.jpg`,
        );
        }
        action = "added";
    }
    return NextResponse.json(
        { success: true, action },
        { status: 200 }
    );
  } catch (error: unknown) {
    console.error("Error highlighting a picture:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
