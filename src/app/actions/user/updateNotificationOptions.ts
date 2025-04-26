"use server";

import { internal_checkAuth } from "@/lib/internalCheckAuth";
import pgConnect from "@/lib/pgConnect";

type NotificationActionState = {
  message: string;
};

const updateNotificationOptions = async (
  _prevState: NotificationActionState,
  formData: FormData,
) => {
  try {
    const user = await internal_checkAuth();
    if (!user || user.status === "unverified" || user.status === "banned")
      return { message: "Not authenticated or authorized" };
    const client = await pgConnect();
    const submissionAccepted = formData.get("submission_accepted");
    const submissionRejected = formData.get("submission_rejected");
    const pictureHighlighted = formData.get("picture_highlighted");
    const comments = formData.get("comments");
    const pictureLikes = formData.get("picture_likes");
    const commentLikes = formData.get("comment_likes");
    const replies = formData.get("replies");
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
    return { message: "" };
  } catch (e) {
    console.log(e);
    return { message: "Unexpected error" };
  }
};
export default updateNotificationOptions;
