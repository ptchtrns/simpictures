export const USER_STATUS = {
  UNVERIFIED: 'unverified',
  BANNED: 'banned',
  NORMAL: 'normal',
  MODERATOR: 'moderator',
} as const;

export type UserStatus = (typeof USER_STATUS)[keyof typeof USER_STATUS];

export default interface SessionUser {
  id: number;
  username: string;
  quickBio: string;
  email: string;
  createdAt: Date;
  pfp: string;
  pfpPreviewHash: string;
  pfpStorageVersion: 1 | 2;
  banner: string;
  bannerPreviewHash: string;
  bannerStorageVersion: 1 | 2;
  status: UserStatus;
  changelogViewed: boolean;
  publicSessionUuid: string;
}
