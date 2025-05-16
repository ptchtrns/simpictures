import { internal_checkAuth } from "@/lib/internalCheckAuth";
import pgConnect from "@/lib/pgConnect";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
    try {
        const client = await pgConnect();
        const user = await internal_checkAuth();
        if(!user)
            return NextResponse.json(
                { error: "Error checking notifications" },
                { status: 401 },
            );
        if (user.status === "banned" || user.status === "unverified")
            return NextResponse.json(
                { error: "Error checking notifications" },
                { status: 401 },
            );
        const result = (
            await client.query(
            `SELECT notification_options FROM users WHERE id = $1`,
            [user.id],
            )
        ).rows[0].notification_options;
        return NextResponse.json(result);
    } catch (error) {
        console.error("Error fetching notifications:", error);
        return NextResponse.json(
        { error: "Error fetching notifications" },
        { status: 500 },
        );
  }
}

export async function POST(request: NextRequest) {
    try {
        const client = await pgConnect();
        const user = await internal_checkAuth();
        if(!user)
            return NextResponse.json(
                { error: "Error checking updating notifications" },
                { status: 401 },
            );
        if (user.status === "banned" || user.status === "unverified")
            return NextResponse.json(
                { error: "Error checking updating notifications" },
                { status: 401 },
            );
        const body = await request.json();
        const submissionAccepted = body.submission_accepted;
        const submissionRejected = body.submission_rejected;
        const pictureHighlighted = body.picture_highlighted;
        const comments = body.comments;
        const pictureLikes = body.picture_likes;
        const commentLikes = body.comment_likes;
        const replies = body.replies;
        const optionsObject = {
            submission_accepted: submissionAccepted,
            submission_rejected: submissionRejected,
            picture_highlighted: pictureHighlighted,
            comments: comments,
            picture_likes: pictureLikes,
            comment_likes: commentLikes,
            replies: replies,
        };
        await client.query(
        `UPDATE users SET notification_options = $1 WHERE id = $2`,
        [JSON.stringify(optionsObject), user.id],
        );
        return new NextResponse(null, {
            status: 204,
        })
    } catch (error) {
        console.error("Error updating notifications:", error);
        return NextResponse.json(
        { error: "Error updating notifications" },
        { status: 500 },
        );
  }
}
