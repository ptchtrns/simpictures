import "server-only";

import { SendMailClient } from "zeptomail";
import ejs from "ejs";

import emailConfirmTemplate from "@/emailTemplates/emailConfirm.html";
import passwordResetTemplate from "@/emailTemplates/passwordReset.html";
import pictureAcceptedTemplate from "@/emailTemplates/pictureAccepted.html";
import pictureRejectedTemplate from "@/emailTemplates/pictureRejected.html";
import pictureHighlightedTemplate from "@/emailTemplates/pictureHighlighted.html";
import commentTemplate from "@/emailTemplates/comment.html";
import replyTemplate from "@/emailTemplates/reply.html";
import pictureLikesTemplate from "@/emailTemplates/pictureLikes.html";
import commentLikeTemplate from "@/emailTemplates/commentLike.html";

import {
  PictureAcceptedEmailPayload,
  PictureRejectedEmailPayload,
  PictureHighlightedEmailPayload,
  PictureLikeEmailPayload,
  CommentEmailPayload,
  CommentLikeEmailPayload,
  ReplyEmailPayload,
} from "@/types/Notification";

async function sendEmail(
  recipientEmail: string,
  recipientUsername: string,
  subject: string,
  htmlbody: string,
) {
  if (!process.env.ZEPTOMAIL_URL || !process.env.ZEPTOMAIL_TOKEN) {
    return console.log("No zeptomail token or url");
  }

  const client = new SendMailClient({
    url: process.env.ZEPTOMAIL_URL,
    token: process.env.ZEPTOMAIL_TOKEN,
  });

  client
    .sendMail({
      from: {
        address: "notifications@simpictures.com",
        name: "SimPictures",
      },
      to: [
        {
          email_address: {
            address: recipientEmail,
            name: recipientUsername,
          },
        },
      ],
      subject,
      htmlbody,
    })
    .catch((error: Error) => console.log("E-mail send error: " + error));
}

export async function sendConfirmEmailLink(
  email: string,
  username: string,
  emailKey: string,
) {
  const htmlContent = ejs.render(emailConfirmTemplate, { email, username, emailKey });
  await sendEmail(email, username, "Confirm your e-mail", htmlContent);
}

export async function sendResetLinkEmail(
  email: string,
  username: string,
  resetKey: string,
) {
  const htmlContent = ejs.render(passwordResetTemplate, { email, username, resetKey });
  await sendEmail(email, username, "Reset your password", htmlContent);
}

export async function sendSubmissionAcceptEmail(payload: PictureAcceptedEmailPayload) {
  const htmlContent = ejs.render(pictureAcceptedTemplate, payload);
  await sendEmail(payload.recipientEmail, payload.recipientUsername, "Your picture got accepted!", htmlContent);
}

export async function sendSubmissionRejectionEmail(payload: PictureRejectedEmailPayload) {
  const htmlContent = ejs.render(pictureRejectedTemplate, {
    username: payload.recipientUsername,
    imageSrc: payload.imageUrl,
  });
  await sendEmail(payload.recipientEmail, payload.recipientUsername, "Your picture got rejected", htmlContent);
}

export async function sendPictureHighlightedEmail(payload: PictureHighlightedEmailPayload) {
  const htmlContent = ejs.render(pictureHighlightedTemplate, {
    username: payload.recipientUsername,
    imageSrc: payload.imageUrl,
  });
  await sendEmail(payload.recipientEmail, payload.recipientUsername, "Your picture got highlighted", htmlContent);
}

export async function sendCommentEmail(payload: CommentEmailPayload) {
  const htmlContent = ejs.render(commentTemplate, {
    username: payload.recipientUsername,
    imageSrc: payload.imageUrl,
    pfpSrc: payload.commentAuthorPfpUrl,
    commentContent: payload.commentContent,
    commentAuthor: payload.commentAuthorUsername,
    pictureUrl: payload.pictureUrl,
  });
  await sendEmail(payload.recipientEmail, payload.recipientUsername, "You received a comment!", htmlContent);
}

export async function sendReplyEmail(payload: ReplyEmailPayload) {
  const htmlContent = ejs.render(replyTemplate, {
    username: payload.recipientUsername,
    imageSrc: payload.imageUrl,
    pfpSrc: payload.replyAuthorPfpUrl,
    commentContent: payload.replyContent,
    commentAuthor: payload.replyAuthorUsername,
    pictureUrl: payload.pictureUrl,
  });
  await sendEmail(payload.recipientEmail, payload.recipientUsername, "Someone replied to your comment!", htmlContent);
}

export async function sendPictureLikeEmail(payload: PictureLikeEmailPayload) {
  const htmlContent = ejs.render(pictureLikesTemplate, {
    username: payload.recipientUsername,
    imageSrc: payload.imageUrl,
    pictureUrl: payload.pictureUrl,
    likesNumber: payload.likesNumber,
  });
  await sendEmail(
    payload.recipientEmail,
    payload.recipientUsername,
    `You've got ${payload.likesNumber} likes on your picture!`,
    htmlContent,
  );
}

export async function sendCommentLikeEmail(payload: CommentLikeEmailPayload) {
  const htmlContent = ejs.render(commentLikeTemplate, {
    username: payload.recipientUsername,
    imageSrc: payload.imageUrl,
    pfpSrc: payload.commentAuthorPfpUrl,
    commentContent: payload.commentContent,
    commentAuthor: payload.commentAuthorUsername,
    pictureUrl: payload.pictureUrl,
  });
  await sendEmail(payload.recipientEmail, payload.recipientUsername, "Someone liked your comment!", htmlContent);
}
