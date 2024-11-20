export interface Notification {
  id: number;
  created_at: Date;
  user_id: number;
  link: string;
  content: string;
  codename: NotificationCodename;
}

export type NotificationCodename = "picture_rejected";
