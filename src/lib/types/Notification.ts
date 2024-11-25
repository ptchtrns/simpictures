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
  | "picture_like_5"
  | "picture_like_15"
  | "comment_like"
  | "reply";
