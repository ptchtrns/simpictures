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
  submission_accepted: NotificationOptionSetting;
  submission_rejected: NotificationOptionSetting;
  comments: NotificationOptionSetting;
  picture_highlighted: NotificationOptionSetting;
  picture_likes: NotificationOptionSetting;
  comment_likes: NotificationOptionSetting;
  replies: NotificationOptionSetting;
};
