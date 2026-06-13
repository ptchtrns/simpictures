import 'server-only';

import {
  NotificationCodename,
  NotificationOptions,
  NotificationPayload,
} from '@/app/types/Notification';
import {
  sendCommentEmail,
  sendCommentLikeEmail,
  sendPictureHighlightedEmail,
  sendPictureLikeEmail,
  sendReplyEmail,
  sendSubmissionAcceptEmail,
  sendSubmissionRejectionEmail,
} from '@/services/email.service';
import {
  selectNotificationExists,
  selectUserForNotification,
  insertNotification,
} from '@/db/queries/notifications';

const codenameToOption: Record<
  NotificationCodename,
  keyof NotificationOptions
> = {
  picture_accepted: 'submission_accepted',
  picture_rejected: 'submission_rejected',
  picture_highlighted: 'picture_highlighted',
  comment: 'comments',
  picture_like_5: 'picture_likes',
  picture_like_15: 'picture_likes',
  comment_like: 'comment_likes',
  reply: 'replies',
};

const sendNotification = async (payload: NotificationPayload) => {
  const notificationExists = await selectNotificationExists(
    payload.instance,
    payload.codename,
  );

  if (notificationExists) return;

  const userRow = await selectUserForNotification(payload.userId);
  if (!userRow) return;

  const notificationOptions: NotificationOptions =
    userRow.notificationOptions as NotificationOptions;
  const setting = notificationOptions[codenameToOption[payload.codename]];
  const doPanel = setting === 'panel' || setting === 'all';
  const doEmail = setting === 'email' || setting === 'all';

  if (doPanel) {
    await insertNotification(
      payload.userId,
      payload.data.panel.link,
      payload.data.panel.text,
      payload.codename,
      payload.data.panel.imageUrl,
      payload.instance,
    );
  }

  if (doEmail) {
    const recipient = {
      recipientEmail: userRow.email,
      recipientUsername: userRow.username,
    };

    switch (payload.codename) {
      case 'picture_accepted': {
        sendSubmissionAcceptEmail({ ...recipient, ...payload.data.email });
        break;
      }
      case 'picture_rejected': {
        sendSubmissionRejectionEmail({ ...recipient, ...payload.data.email });
        break;
      }
      case 'picture_highlighted': {
        sendPictureHighlightedEmail({ ...recipient, ...payload.data.email });
        break;
      }
      case 'picture_like_5':
      case 'picture_like_15': {
        sendPictureLikeEmail({ ...recipient, ...payload.data.email });
        break;
      }
      case 'comment': {
        sendCommentEmail({ ...recipient, ...payload.data.email });
        break;
      }
      case 'comment_like': {
        sendCommentLikeEmail({ ...recipient, ...payload.data.email });
        break;
      }
      case 'reply': {
        sendReplyEmail({ ...recipient, ...payload.data.email });
        break;
      }
    }
  }
};

export default sendNotification;
