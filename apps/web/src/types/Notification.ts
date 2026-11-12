// Notifications in database

export type { NotificationRow as Notification } from '@/db/queries/notifications';

export type NotificationCodename =
  | 'picture_accepted'
  | 'picture_rejected'
  | 'comment'
  | 'picture_highlighted'
  | 'picture_like_5'
  | 'picture_like_15'
  | 'comment_like'
  | 'reply'
  | 'report_resolved'
  | 'appeal_denied'
  | 'sign_in';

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
  reports: NotificationOptionSetting;
  sign_ins: NotificationOptionSetting;
};

// Types for notificationService and emailService functions

// Picture the notification is about, sendNotification builds the image URLs from it
export type NotificationPicture = {
  storageVersion: 1 | 2;
  image: string;
};

export type BaseEmailPayload = {
  recipientEmail: string;
  recipientUsername: string;
};

export type ConfirmLinkEmailPayload = BaseEmailPayload & {
  emailKey: string;
};

// Security e-mail, sent regardless of notification settings
export type TwoFactorChangeEmailPayload = BaseEmailPayload & {
  // 'reset' is support removing every passkey
  change: 'added' | 'removed' | 'reset';
  passkeyName: string | null;
  twoFactorOff: boolean;
};

export type ResetLinkEmailPayload = BaseEmailPayload & {
  resetKey: string;
};

// Template data specific to each notification email
type PictureAcceptedPayload = {
  discordInviteUrl: string;
};

type PictureRejectedPayload = {
  rejectionReasons: string[];
  discordInviteUrl: string;
};

type PictureLikeEmailPayload = {
  likesNumber: 5 | 15;
};

type CommentEmailPayload = {
  commentAuthorUsername: string;
  commentAuthorPfpUrl: string;
  commentContent: string;
};

type ReplyEmailPayload = {
  replyAuthorUsername: string;
  replyAuthorPfpUrl: string;
  replyContent: string;
};

type ReportResolvedEmailPayload = {
  // E.g. "edit request on picture ID 12"
  subject: string;
  resolutionNote: string | null;
};

type SignInEmailPayload = {
  // HH:MM:SS DD.MM.YYYY UTC
  time: string;
  method: string;
  platform: string;
  location: string;
  ip: string;
};

type MakeParams<TCodename extends NotificationCodename, TEmail> = {
  userId: number;
  codename: TCodename;
  instance: number;
  // Panel text
  text: string;
  // Site path used by both the panel entry and the email
  link: string;
  // Null for notifications not about a picture
  picture: NotificationPicture | null;
  email: TEmail;
};

export type NotificationPayload =
  | MakeParams<'picture_accepted', PictureAcceptedPayload>
  | MakeParams<'picture_rejected', PictureRejectedPayload>
  | MakeParams<'picture_highlighted', Record<never, never>>
  | MakeParams<'picture_like_5' | 'picture_like_15', PictureLikeEmailPayload>
  | MakeParams<'comment', CommentEmailPayload>
  | MakeParams<'comment_like', CommentEmailPayload>
  | MakeParams<'reply', ReplyEmailPayload>
  | MakeParams<'report_resolved' | 'appeal_denied', ReportResolvedEmailPayload>
  | MakeParams<'sign_in', SignInEmailPayload>;

// Full template data for a notification email, the shared fields are added by sendNotification
export type NotificationEmailPayload<TCodename extends NotificationCodename> =
  BaseEmailPayload &
    Extract<NotificationPayload, { codename: TCodename }>['email'] & {
      imageUrl: string | null;
      picturePath: string;
    };
