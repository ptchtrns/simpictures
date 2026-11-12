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
import reportResolvedTemplate from '@/lib/emailTemplates/reportResolved.html';
import appealDeniedTemplate from '@/lib/emailTemplates/appealDenied.html';
import signInTemplate from '@/lib/emailTemplates/signIn.html';
import twoFactorChangeTemplate from '@/lib/emailTemplates/twoFactorChange.html';
import { displayTimestamp } from '@/lib/utils/displayTimestamp';

import { getConfig, getIntegration } from '@/lib/config';
import {
  ConfirmLinkEmailPayload,
  NotificationCodename,
  NotificationEmailPayload,
  ResetLinkEmailPayload,
  TwoFactorChangeEmailPayload,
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

const twoFactorChangeSubjects: Record<
  TwoFactorChangeEmailPayload['change'],
  string
> = {
  added: 'A passkey was added to your account',
  removed: 'A passkey was removed from your account',
  reset: 'Two-factor authentication was reset on your account',
};

export async function sendTwoFactorChangeEmail(
  payload: TwoFactorChangeEmailPayload,
) {
  const htmlContent = renderTemplate(twoFactorChangeTemplate, {
    ...payload,
    time: `${displayTimestamp(new Date())} UTC`,
  });
  await sendEmail(
    payload.recipientEmail,
    payload.recipientUsername,
    twoFactorChangeSubjects[payload.change],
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

const notificationEmails: Record<
  NotificationCodename,
  { template: string; subject: string }
> = {
  picture_accepted: {
    template: pictureAcceptedTemplate,
    subject: 'Your picture is live on SimPictures!',
  },
  picture_rejected: {
    template: pictureRejectedTemplate,
    subject: "Your picture wasn't approved — here's why",
  },
  picture_highlighted: {
    template: pictureHighlightedTemplate,
    subject: 'Your picture got highlighted',
  },
  picture_like_5: {
    template: pictureLikesTemplate,
    subject: "You've got 5 likes on your picture!",
  },
  picture_like_15: {
    template: pictureLikesTemplate,
    subject: "You've got 15 likes on your picture!",
  },
  comment: {
    template: commentTemplate,
    subject: 'You received a comment!',
  },
  comment_like: {
    template: commentLikeTemplate,
    subject: 'Someone liked your comment!',
  },
  reply: {
    template: replyTemplate,
    subject: 'Someone replied to your comment!',
  },
  report_resolved: {
    template: reportResolvedTemplate,
    subject: 'Your report has been resolved',
  },
  appeal_denied: {
    template: appealDeniedTemplate,
    subject: 'Your appeal has been reviewed',
  },
  sign_in: {
    template: signInTemplate,
    subject: 'New sign-in to your SimPictures account',
  },
};

export async function sendNotificationEmail<
  TCodename extends NotificationCodename,
>(codename: TCodename, payload: NotificationEmailPayload<TCodename>) {
  const { template, subject } = notificationEmails[codename];
  const htmlContent = renderTemplate(template, payload);
  await sendEmail(
    payload.recipientEmail,
    payload.recipientUsername,
    subject,
    htmlContent,
  );
}
