import 'server-only';

import { SendMailClient } from 'zeptomail';
import ejs from 'ejs';

import emailConfirmTemplate from '@/lib/emailTemplates/emailConfirm.html';
import passwordResetTemplate from '@/lib/emailTemplates/passwordReset.html';
import pictureAcceptedTemplate from '@/lib/emailTemplates/pictureAccepted.html';
import pictureRejectedTemplate from '@/lib/emailTemplates/pictureRejected.html';
import pictureHighlightedTemplate from '@/lib/emailTemplates/pictureHighlighted.html';
import commentTemplate from '@/lib/emailTemplates/comment.html';
import replyTemplate from '@/lib/emailTemplates/reply.html';
import pictureLikesTemplate from '@/lib/emailTemplates/pictureLikes.html';
import commentLikeTemplate from '@/lib/emailTemplates/commentLike.html';
import gdprExportTemplate from '@/lib/emailTemplates/gdprExport.html';

import { getConfig, getIntegration } from '@/lib/config';
import {
  ConfirmLinkEmailPayload,
  ResetLinkEmailPayload,
  ExtractEmailPayload,
  WithRecipient,
} from '@/types/Notification';

const FROM_ADDRESS = 'notifications@notify.simpictures.com';
const FROM_NAME = 'SimPictures';

// Templates build links from baseUrl, so local mail points at the dev server.
function renderTemplate(template: string, data: object) {
  const [, config] = getConfig();
  return ejs.render(template, {
    ...data,
    baseUrl: config?.NEXT_PUBLIC_BASE_URL,
  });
}

async function sendEmail(
  recipientEmail: string,
  recipientUsername: string,
  subject: string,
  htmlbody: string,
) {
  const [configError, config] = getConfig();
  if (configError) {
    console.error('Email service not configured');
    return;
  }

  if (config.MAILPIT_URL) {
    fetch(new URL('/api/v1/send', config.MAILPIT_URL), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        From: { Email: FROM_ADDRESS, Name: FROM_NAME },
        To: [{ Email: recipientEmail, Name: recipientUsername }],
        Subject: subject,
        HTML: htmlbody,
      }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
      })
      .catch((error: Error) =>
        console.log('E-mail send error (Mailpit): ' + error.message),
      );
    return;
  }

  const [zeptomailError, zeptomail] = getIntegration('zeptomail');
  if (zeptomailError) {
    console.warn(
      `E-mail "${subject}" to ${recipientEmail} not sent: neither MAILPIT_URL nor ZeptoMail is configured.`,
    );
    return;
  }

  const client = new SendMailClient({
    url: zeptomail.ZEPTOMAIL_URL,
    token: zeptomail.ZEPTOMAIL_TOKEN,
  });

  client
    .sendMail({
      from: {
        address: FROM_ADDRESS,
        name: FROM_NAME,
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
    .catch((error: Error) =>
      console.log('E-mail send error: ' + JSON.stringify(error)),
    );
}

export async function sendConfirmEmailLink(payload: ConfirmLinkEmailPayload) {
  const htmlContent = renderTemplate(emailConfirmTemplate, payload);
  await sendEmail(
    payload.recipientEmail,
    payload.recipientUsername,
    'Confirm your e-mail',
    htmlContent,
  );
}

export async function sendResetLinkEmail(payload: ResetLinkEmailPayload) {
  const htmlContent = renderTemplate(passwordResetTemplate, payload);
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
  const htmlContent = renderTemplate(pictureAcceptedTemplate, payload);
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
  const htmlContent = renderTemplate(pictureRejectedTemplate, payload);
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
  const htmlContent = renderTemplate(pictureHighlightedTemplate, payload);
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
  const htmlContent = renderTemplate(commentTemplate, payload);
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
  const htmlContent = renderTemplate(replyTemplate, payload);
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
  const htmlContent = renderTemplate(pictureLikesTemplate, payload);
  await sendEmail(
    payload.recipientEmail,
    payload.recipientUsername,
    `You've got ${payload.likesNumber} likes on your picture!`,
    htmlContent,
  );
}

export async function sendGdprExportEmail(payload: {
  recipientEmail: string;
  recipientUsername: string;
  requestKey: string;
}) {
  const htmlContent = renderTemplate(gdprExportTemplate, payload);
  await sendEmail(
    payload.recipientEmail,
    payload.recipientUsername,
    'Your SimPictures data export is ready',
    htmlContent,
  );
}

export async function sendCommentLikeEmail(
  payload: WithRecipient<ExtractEmailPayload<'comment_like'>>,
) {
  const htmlContent = renderTemplate(commentLikeTemplate, payload);
  await sendEmail(
    payload.recipientEmail,
    payload.recipientUsername,
    'Someone liked your comment!',
    htmlContent,
  );
}
