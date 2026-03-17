import 'server-only';

import { SendMailClient } from 'zeptomail';
import ejs from 'ejs';

import emailConfirmTemplate from '@/emailTemplates/emailConfirm.html';
import passwordResetTemplate from '@/emailTemplates/passwordReset.html';
import pictureAcceptedTemplate from '@/emailTemplates/pictureAccepted.html';
import pictureRejectedTemplate from '@/emailTemplates/pictureRejected.html';
import pictureHighlightedTemplate from '@/emailTemplates/pictureHighlighted.html';
import commentTemplate from '@/emailTemplates/comment.html';
import replyTemplate from '@/emailTemplates/reply.html';
import pictureLikesTemplate from '@/emailTemplates/pictureLikes.html';
import commentLikeTemplate from '@/emailTemplates/commentLike.html';

import {
  ConfirmLinkEmailPayload,
  ResetLinkEmailPayload,
  ExtractEmailPayload,
  WithRecipient,
} from '@/types/Notification';

async function sendEmail(
  recipientEmail: string,
  recipientUsername: string,
  subject: string,
  htmlbody: string,
) {
  if (!process.env.ZEPTOMAIL_URL || !process.env.ZEPTOMAIL_TOKEN) {
    return console.log('No zeptomail token or url');
  }

  const client = new SendMailClient({
    url: process.env.ZEPTOMAIL_URL,
    token: process.env.ZEPTOMAIL_TOKEN,
  });

  client
    .sendMail({
      from: {
        address: 'notifications@simpictures.com',
        name: 'SimPictures',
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
    .catch((error: Error) => console.log('E-mail send error: ' + error));
}

export async function sendConfirmEmailLink(payload: ConfirmLinkEmailPayload) {
  const htmlContent = ejs.render(emailConfirmTemplate, payload);
  await sendEmail(
    payload.recipientEmail,
    payload.recipientUsername,
    'Confirm your e-mail',
    htmlContent,
  );
}

export async function sendResetLinkEmail(payload: ResetLinkEmailPayload) {
  const htmlContent = ejs.render(passwordResetTemplate, payload);
  await sendEmail(
    payload.recipientEmail,
    payload.recipientUsername,
    'Reset your password',
    htmlContent,
  );
}

export async function sendSubmissionAcceptEmail(
  payload: WithRecipient<ExtractEmailPayload<'picture_accepted'>>,
) {
  const htmlContent = ejs.render(pictureAcceptedTemplate, payload);
  await sendEmail(
    payload.recipientEmail,
    payload.recipientUsername,
    'Your picture is live on SimPictures!',
    htmlContent,
  );
}

export async function sendSubmissionRejectionEmail(
  payload: WithRecipient<ExtractEmailPayload<'picture_rejected'>>,
) {
  const htmlContent = ejs.render(pictureRejectedTemplate, payload);
  await sendEmail(
    payload.recipientEmail,
    payload.recipientUsername,
    "Your picture wasn't approved — here's why",
    htmlContent,
  );
}

export async function sendPictureHighlightedEmail(
  payload: WithRecipient<ExtractEmailPayload<'picture_highlighted'>>,
) {
  const htmlContent = ejs.render(pictureHighlightedTemplate, payload);
  await sendEmail(
    payload.recipientEmail,
    payload.recipientUsername,
    'Your picture got highlighted',
    htmlContent,
  );
}

export async function sendCommentEmail(
  payload: WithRecipient<ExtractEmailPayload<'comment'>>,
) {
  const htmlContent = ejs.render(commentTemplate, payload);
  await sendEmail(
    payload.recipientEmail,
    payload.recipientUsername,
    'You received a comment!',
    htmlContent,
  );
}

export async function sendReplyEmail(
  payload: WithRecipient<ExtractEmailPayload<'reply'>>,
) {
  const htmlContent = ejs.render(replyTemplate, payload);
  await sendEmail(
    payload.recipientEmail,
    payload.recipientUsername,
    'Someone replied to your comment!',
    htmlContent,
  );
}

export async function sendPictureLikeEmail(
  payload: WithRecipient<
    ExtractEmailPayload<'picture_like_5' | 'picture_like_15'>
  >,
) {
  const htmlContent = ejs.render(pictureLikesTemplate, payload);
  await sendEmail(
    payload.recipientEmail,
    payload.recipientUsername,
    `You've got ${payload.likesNumber} likes on your picture!`,
    htmlContent,
  );
}

export async function sendCommentLikeEmail(
  payload: WithRecipient<ExtractEmailPayload<'comment_like'>>,
) {
  const htmlContent = ejs.render(commentLikeTemplate, payload);
  await sendEmail(
    payload.recipientEmail,
    payload.recipientUsername,
    'Someone liked your comment!',
    htmlContent,
  );
}
