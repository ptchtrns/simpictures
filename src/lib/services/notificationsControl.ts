import "server-only";

import pgConnect from "../db/pgConnect";
import {
  NotificationCodename,
  NotificationOptions,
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
import { pfpUrl } from "../utils/profileImages";

const sendNotification = async (
  userId: number,
  link: string,
  instance: number | null,
  content: string,
  codename: NotificationCodename,
  image: string | null,
) => {
  const client = await pgConnect();
  const notificationOptions: NotificationOptions = (
    await client.query(`SELECT notification_options FROM users WHERE id = $1`, [
      userId,
    ])
  ).rows[0].notification_options;
  let sendEmail,
    sendNotification = false;
  switch (codename) {
    case "picture_accepted":
      if (notificationOptions.submission_accepted === "panel")
        sendNotification = true;
      else if (notificationOptions.submission_accepted === "email")
        sendEmail = true;
      else if (notificationOptions.submission_accepted === "all") {
        sendNotification = true;
        sendEmail = true;
      }
      break;
    case "picture_rejected":
      if (notificationOptions.submission_rejected === "panel")
        sendNotification = true;
      else if (notificationOptions.submission_rejected === "email")
        sendEmail = true;
      else if (notificationOptions.submission_rejected === "all") {
        sendNotification = true;
        sendEmail = true;
      }
      break;
    case "picture_highlighted":
      if (notificationOptions.picture_highlighted === "panel")
        sendNotification = true;
      else if (notificationOptions.picture_highlighted === "email")
        sendEmail = true;
      else if (notificationOptions.picture_highlighted === "all") {
        sendNotification = true;
        sendEmail = true;
      }
      break;
    case "comment":
      if (notificationOptions.comments === "panel") sendNotification = true;
      else if (notificationOptions.comments === "email") sendEmail = true;
      else if (notificationOptions.comments === "all") {
        sendNotification = true;
        sendEmail = true;
      }
      break;
    case "picture_like_5":
    case "picture_like_15":
      if (notificationOptions.picture_likes === "panel")
        sendNotification = true;
      else if (notificationOptions.picture_likes === "email") sendEmail = true;
      else if (notificationOptions.picture_likes === "all") {
        sendNotification = true;
        sendEmail = true;
      }
      break;
    case "comment_like":
      if (notificationOptions.comment_likes === "panel")
        sendNotification = true;
      else if (notificationOptions.comment_likes === "email") sendEmail = true;
      else if (notificationOptions.comment_likes === "all") {
        sendNotification = true;
        sendEmail = true;
      }
      break;
    case "reply":
      if (notificationOptions.replies === "panel") sendNotification = true;
      else if (notificationOptions.replies === "email") sendEmail = true;
      else if (notificationOptions.replies === "all") {
        sendNotification = true;
        sendEmail = true;
      }
      break;
  }
  if (sendNotification) {
    await client.query(
      `INSERT INTO notifications (user_id, link, content, codename, image, instance) VALUES ($1, $2, $3, $4, $5, $6)`,
      [userId, link, content, codename, image, instance],
    );
  }
  if (sendEmail) {
    const moreUserInfo = (
      await client.query(`SELECT email, username FROM users WHERE id = $1`, [
        userId,
      ])
    ).rows[0];
    switch (codename) {
      case "picture_accepted":
        sendSubmissionAcceptEmail(
          moreUserInfo.email,
          moreUserInfo.username,
          image as string,
        );
        break;
      case "picture_rejected":
        sendSubmissionRejectionEmail(
          moreUserInfo.email,
          moreUserInfo.username,
          image as string,
        );
        break;
      case "picture_highlighted":
        sendPictureHighlightedEmail(
          moreUserInfo.email,
          moreUserInfo.username,
          image as string,
        );
        break;
      case "comment":
        const moreCommentInfo = (
          await client.query(
            `SELECT u.username, u.pfp, c.content, c.picture_id FROM comments c JOIN users u ON c.user_id = u.id WHERE c.id = $1`,
            [instance],
          )
        ).rows[0];
        sendCommentEmail(
          moreUserInfo.email,
          moreUserInfo.username,
          image as string,
          pfpUrl(moreCommentInfo.pfp),
          moreCommentInfo.content,
          moreCommentInfo.username,
          `https://simpictures.com/picture/${moreCommentInfo.picture_id}`,
        );
        break;
      case "picture_like_5":
        sendPictureLikeEmail(
          moreUserInfo.email,
          moreUserInfo.username,
          image as string,
          instance?.toString() as string,
          5,
        );
        break;
      case "picture_like_15":
        sendPictureLikeEmail(
          moreUserInfo.email,
          moreUserInfo.username,
          image as string,
          instance?.toString() as string,
          15,
        );
        break;
      case "comment_like":
        const moreLikedCommentInfo = (
          await client.query(
            `SELECT u.username, u.pfp, c.content, c.picture_id FROM comments c JOIN users u ON c.user_id = u.id WHERE c.id = $1`,
            [instance],
          )
        ).rows[0];
        sendCommentLikeEmail(
          moreUserInfo.email,
          moreUserInfo.username,
          image as string,
          pfpUrl(moreLikedCommentInfo.pfp),
          moreLikedCommentInfo.content,
          moreLikedCommentInfo.username,
          `https://simpictures.com/picture/${moreLikedCommentInfo.picture_id}`,
        );
        break;
      case "reply":
        const moreReplyInfo = (
          await client.query(
            `SELECT u.username, u.pfp, c.content, c.picture_id FROM comments c JOIN users u ON c.user_id = u.id WHERE c.id = $1`,
            [instance],
          )
        ).rows[0];
        sendReplyEmail(
          moreUserInfo.email,
          moreUserInfo.username,
          image as string,
          pfpUrl(moreReplyInfo.pfp),
          moreReplyInfo.content,
          moreReplyInfo.username,
          `https://simpictures.com/picture/${moreReplyInfo.picture_id}`,
        );
        break;
    }
  }
};

export default sendNotification;
