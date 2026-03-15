export interface Notification {
  id: number;
  created_at: Date;
  user_id: number;
  link: string;
  content: string;
  codename: NotificationCodename;
  image: string | null;
  seen: Date | null;
}

export type NotificationCodename =
  | "picture_accepted"
  | "picture_rejected"
  | "comment"
  | "picture_highlighted"
  | "picture_like_5"
  | "picture_like_15"
  | "comment_like"
  | "reply";

export type NotificationOptionSetting = "none" | "panel" | "email" | "all";

export type NotificationOptions = {
  replies: NotificationOptionSetting;
  comments: NotificationOptionSetting;
  comment_likes: NotificationOptionSetting;
  picture_likes: NotificationOptionSetting;
  picture_highlighted: NotificationOptionSetting;
  submission_accepted: NotificationOptionSetting;
  submission_rejected: NotificationOptionSetting;
};

export type PanelNotificationContent = {
  text: string;
};

// Recipient info added by notificationsService after DB lookup — not provided by callers
export type BaseEmailPayload = {
  recipientEmail: string;
  recipientUsername: string;
};

// Email content types — what callers put in content.email (no recipient info)
type PictureEmailContent = {
  imageUrl: string;
  pictureUrl: string;
};

type PictureLikeEmailContent = PictureEmailContent & {
  likesNumber: 5 | 15;
};

type CommentEmailContent = PictureEmailContent & {
  commentAuthorUsername: string;
  commentAuthorPfpUrl: string;
  commentContent: string;
};

type ReplyEmailContent = PictureEmailContent & {
  replyAuthorUsername: string;
  replyAuthorPfpUrl: string;
  replyContent: string;
};

// Full email payload types — used by emailControl.ts (BaseEmailPayload merged in by notificationsService)
export type PictureAcceptedEmailPayload = BaseEmailPayload & PictureEmailContent;
export type PictureRejectedEmailPayload = BaseEmailPayload & PictureEmailContent;
export type PictureHighlightedEmailPayload = BaseEmailPayload & PictureEmailContent;
export type PictureLikeEmailPayload = BaseEmailPayload & PictureLikeEmailContent;
export type CommentEmailPayload = BaseEmailPayload & CommentEmailContent;
export type CommentLikeEmailPayload = BaseEmailPayload & CommentEmailContent;
export type ReplyEmailPayload = BaseEmailPayload & ReplyEmailContent;

// Notification payload types
type BasePayload = {
  userId: number;
  link: string;
  image: string | null;
  content: { panel: PanelNotificationContent };
};

type PictureAcceptedPayload = BasePayload & {
  codename: "picture_accepted";
  instance?: never;
  content: BasePayload["content"] & { email: PictureEmailContent };
};

type PictureRejectedPayload = BasePayload & {
  codename: "picture_rejected";
  instance?: never;
  content: BasePayload["content"] & { email: PictureEmailContent };
};

type PictureHighlightedPayload = BasePayload & {
  codename: "picture_highlighted";
  instance?: never;
  content: BasePayload["content"] & { email: PictureEmailContent };
};

type PictureLikePayload = BasePayload & {
  codename: "picture_like_5" | "picture_like_15";
  instance?: never;
  content: BasePayload["content"] & { email: PictureLikeEmailContent };
};

type CommentPayload = BasePayload & {
  codename: "comment";
  instance: number;
  content: BasePayload["content"] & { email: CommentEmailContent };
};

type CommentLikePayload = BasePayload & {
  codename: "comment_like";
  instance: number;
  content: BasePayload["content"] & { email: CommentEmailContent };
};

type ReplyPayload = BasePayload & {
  codename: "reply";
  instance: number;
  content: BasePayload["content"] & { email: ReplyEmailContent };
};

export type NotificationPayload =
  | PictureAcceptedPayload
  | PictureRejectedPayload
  | PictureHighlightedPayload
  | PictureLikePayload
  | CommentPayload
  | CommentLikePayload
  | ReplyPayload;
