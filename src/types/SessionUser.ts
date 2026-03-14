export const USER_STATUS = {
  UNVERIFIED: "unverified",
  BANNED: "banned",
  NORMAL: "normal",
  MODERATOR: "moderator",
} as const;

export type UserStatus =
  (typeof USER_STATUS)[keyof typeof USER_STATUS];

export default interface SessionUser {
  id: number;
  username: string;
  quick_bio: string;
  email: string;
  created_at: Date;
  pfp: string;
  pfp_preview_hash: string;
  banner: string;
  banner_preview_hash: string;
  status: UserStatus;
  changelog_viewed: boolean;
  public_session_uuid: string;
}
