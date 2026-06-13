export interface pgFullUser {
  id: number;
  createdAt: Date;
  username: string;
  status: 'unverified' | 'banned' | 'normal' | 'moderator';
  password: string;
  email: string;
  banner: string;
  bannerPreviewHash: string;
  quickBio: string;
  bio: string;
  newsletter: boolean;
  emailVerifyKey: string | null;
  passwordChangeKey: string | null;
  passwordChangeAt: Date | null;
  homeAirportId: number | null;
  homeAirportIcao: string;
  pfp: string;
  pfpPreviewHash: string;
}

export interface pgUser {
  id: number;
  createdAt: Date;
  username: string;
  status: 'unverified' | 'banned' | 'normal' | 'moderator';
  banner: string;
  bannerPreviewHash: string | null;
  bannerStorageVersion: 1 | 2;
  quickBio: string;
  bio: string;
  homeAirportId: number | null;
  homeAirportIcao: string | null;
  homeAirportName: string | null;
  pfp: string | null;
  pfpPreviewHash: string | null;
  pfpStorageVersion: 1 | 2;
  idMdb?: string;
}
