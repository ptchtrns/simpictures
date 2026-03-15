import "server-only";

import pgConnect from "../db/pgConnect";
import {
  NotificationCodename,
  NotificationOptions,
  NotificationPayload,
} from "../../types/Notification";
import {
  sendCommentEmail,
  sendCommentLikeEmail,
  sendPictureHighlightedEmail,
  sendPictureLikeEmail,
  sendReplyEmail,
  sendSubmissionAcceptEmail,
  sendSubmissionRejectionEmail,
} from "./emailControl";

const codenameToOption: Record<NotificationCodename, keyof NotificationOptions> =
  {
    picture_accepted: "submission_accepted",
    picture_rejected: "submission_rejected",
    picture_highlighted: "picture_highlighted",
    comment: "comments",
    picture_like_5: "picture_likes",
    picture_like_15: "picture_likes",
    comment_like: "comment_likes",
    reply: "replies",
  };

const sendNotification = async (payload: NotificationPayload) => {
  const client = await pgConnect();

  const userRow = (
    await client.query(
      `SELECT notification_options, email, username FROM users WHERE id = $1`,
      [payload.userId],
    )
  ).rows[0];

  const notificationOptions: NotificationOptions = userRow.notification_options;
  const setting = notificationOptions[codenameToOption[payload.codename]];
  const doPanel = setting === "panel" || setting === "all";
  const doEmail = setting === "email" || setting === "all";

  if (doPanel) {
    await client.query(
      `INSERT INTO notifications (user_id, link, content, codename, image, instance) VALUES ($1, $2, $3, $4, $5, $6)`,
      [payload.userId, payload.link, payload.content.panel.text, payload.codename, payload.image, payload.instance],
    );
  }

  if (doEmail) {
    const recipient = { recipientEmail: userRow.email, recipientUsername: userRow.username };

    switch (payload.codename) {
      case "picture_accepted":
        sendSubmissionAcceptEmail({ ...recipient, ...payload.content.email });
        break;
      case "picture_rejected":
        sendSubmissionRejectionEmail({ ...recipient, ...payload.content.email });
        break;
      case "picture_highlighted":
        sendPictureHighlightedEmail({ ...recipient, ...payload.content.email });
        break;
      case "picture_like_5":
      case "picture_like_15":
        sendPictureLikeEmail({ ...recipient, ...payload.content.email });
        break;
      case "comment":
        sendCommentEmail({ ...recipient, ...payload.content.email });
        break;
      case "comment_like":
        sendCommentLikeEmail({ ...recipient, ...payload.content.email });
        break;
      case "reply":
        sendReplyEmail({ ...recipient, ...payload.content.email });
        break;
    }
  }
};

export default sendNotification;
