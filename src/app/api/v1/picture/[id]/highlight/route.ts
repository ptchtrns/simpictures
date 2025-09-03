import discordLogger from "@/lib/discordLogger";
import { internal_checkAuth } from "@/lib/internalCheckAuth";
import sendNotification from "@/lib/notificationsControl";
import pgConnect from "@/lib/pgConnect";
import { NextRequest, NextResponse } from "next/server";

// eslint-disable-next-line no-unused-vars
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const id = Number((await params).id); // Extract the `id` from the body

    // Validate the ID
    if (!id || typeof id !== "number") {
      return NextResponse.json(
        { error: "Invalid ID format. ID must be a number." },
        { status: 400 },
      );
    }

    const client = await pgConnect();
    const user = await internal_checkAuth();

    // Check if the user is authorized
    if (!user) {
      return NextResponse.json(
        { error: "Not authenticated." },
        { status: 403 },
      );
    }

    if (user.status !== "moderator") {
      return NextResponse.json(
        { error: "Unauthorized. Only moderators can highlight pictures." },
        { status: 403 },
      );
    }

    await client.query(
      `
        INSERT INTO highlighted_pictures (picture_id, highlighted_by)
        VALUES ($1,$2)
        ON CONFLICT (picture_id) DO NOTHING
        `,
      [id, user.id],
    );

    const info = (
      await client.query(
        `
        SELECT user_id, image FROM pictures WHERE id = $1
        `,
        [id],
      )
    ).rows[0];

    await sendNotification(
      info.user_id,
      `/picture/${id}`,
      id,
      "Congrats, your picture has been highlighted!",
      "picture_highlighted",
      `https://d1ikoftgz8tdc3.cloudfront.net/${info.image}.jpg`,
    );

    await discordLogger(
      "Submission highlighted",
      `Submission #${id} highlighted by ${user.username}`,
    );

    return NextResponse.json(
      {
        success: true,
        message: `Picture with ID ${id} highlighted successfully.`,
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    console.error("Error highlighting a picture:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
