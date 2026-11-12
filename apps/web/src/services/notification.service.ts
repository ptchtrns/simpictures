import 'server-only';

import { generatePictureUrl } from '@simpictures/shared';

import {
  NotificationCodename,
  NotificationOptions,
  NotificationPayload,
} from '@/types/Notification';
import { sendNotificationEmail } from '@/services/email.service';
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
  report_resolved: 'reports',
  appeal_denied: 'reports',
  sign_in: 'sign_ins',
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
  const imageUrl = (size: 'small' | 'full') =>
    payload.picture
      ? generatePictureUrl(
          payload.picture.storageVersion,
          payload.picture.image,
          size,
        )
      : null;

  if (doPanel) {
    await insertNotification(
      payload.userId,
      payload.link,
      payload.text,
      payload.codename,
      // Panel list shows 140x90 thumbnails
      imageUrl('small'),
      payload.instance,
    );
  }

  if (doEmail) {
    sendNotificationEmail(payload.codename, {
      ...payload.email,
      recipientEmail: userRow.email,
      recipientUsername: userRow.username,
      // Emails show the picture full width, and Outlook doesn't render WebP
      imageUrl: imageUrl('full'),
      picturePath: payload.link,
    });
  }
};

export default sendNotification;
