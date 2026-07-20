// Notifications in database

export interface Notification {
  id: number;
  createdAt: Date;
  userId: number;
  link: string;
  content: string;
  codename: NotificationCodename;
  image: string | null;
  seen: Date | null;
}

export type NotificationCodename =
  | 'picture_accepted'
  | 'picture_rejected'
  | 'comment'
  | 'picture_highlighted'
  | 'picture_like_5'
  | 'picture_like_15'
  | 'comment_like'
  | 'reply';

// Notification settings

export type NotificationOptionSetting = 'none' | 'panel' | 'email' | 'all';

export type NotificationOptions = {
  replies: NotificationOptionSetting;
  comments: NotificationOptionSetting;
  comment_likes: NotificationOptionSetting;
  picture_likes: NotificationOptionSetting;
  picture_highlighted: NotificationOptionSetting;
  submission_accepted: NotificationOptionSetting;
  submission_rejected: NotificationOptionSetting;
};

// Types for notificationService and emailService functions

export type PanelNotificationPayload = {
  text: string;
  link: string;
  imageUrl: string;
};

export type BaseEmailPayload = {
  recipientEmail: string;
  recipientUsername: string;
};

// Adds recipient info to any email payload — used in emailService function signatures
export type WithRecipient<T> = BaseEmailPayload & T;

export type ConfirmLinkEmailPayload = BaseEmailPayload & {
  emailKey: string;
};

export type ResetLinkEmailPayload = BaseEmailPayload & {
  resetKey: string;
};

// Notification email payloads — no recipient info, that is fetched inside sendNotification
type PictureEmailPayload = {
  imageUrl: string;
  pictureUrl: string;
};

type PictureAcceptedPayload = PictureEmailPayload & {
  discordInviteUrl: string;
};

type PictureRejectedPayload = PictureEmailPayload & {
  rejectionReasons: string[];
  discordInviteUrl: string;
};

type PictureLikeEmailPayload = PictureEmailPayload & {
  likesNumber: 5 | 15;
};

type CommentEmailPayload = PictureEmailPayload & {
  commentAuthorUsername: string;
  commentAuthorPfpUrl: string;
  commentContent: string;
};

type ReplyEmailPayload = PictureEmailPayload & {
  replyAuthorUsername: string;
  replyAuthorPfpUrl: string;
  replyContent: string;
};

type BaseParams = {
  userId: number;
  data: { panel: PanelNotificationPayload };
};

type MakeParams<TCodename extends NotificationCodename, TEmail> = BaseParams & {
  codename: TCodename;
  instance: number;
  data: BaseParams['data'] & { email: TEmail };
};

export type NotificationPayload =
  | MakeParams<'picture_accepted', PictureAcceptedPayload>
  | MakeParams<'picture_rejected', PictureRejectedPayload>
  | MakeParams<'picture_highlighted', PictureEmailPayload>
  | MakeParams<'picture_like_5' | 'picture_like_15', PictureLikeEmailPayload>
  | MakeParams<'comment', CommentEmailPayload>
  | MakeParams<'comment_like', CommentEmailPayload>
  | MakeParams<'reply', ReplyEmailPayload>;

// Email payload types derived from NotificationPayload
export type ExtractEmailPayload<TCodename extends NotificationCodename> =
  Extract<NotificationPayload, { codename: TCodename }>['data']['email'];
