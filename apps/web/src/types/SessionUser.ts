import type { UserRole } from '@simpictures/shared';

export { USER_ROLE, USER_ROLES } from '@simpictures/shared';
export type { UserRole };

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
  roles: UserRole[];
  changelogViewed: boolean;
  publicSessionUuid: string;
}
