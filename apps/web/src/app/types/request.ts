import { Area } from 'react-easy-crop';

export type UpdateProfilePayload = {
  pfpUuid?: string;
  pfpCrop?: Area;
  pfpMimeType?: string;
  removePfp?: boolean;
  bannerUuid?: string;
  bannerMode?: 'image' | 'color';
  bannerCrop?: Area;
  bannerColor?: string;
  bannerMimeType?: string;
  quickBio: string;
  bio: string;
  homeAirportId: number | null;
};
