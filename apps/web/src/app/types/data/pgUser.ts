export interface pgFullUser {
  id: number;
  created_at: Date;
  username: string;
  status: 'unverified' | 'banned' | 'normal' | 'moderator';
  password: string;
  email: string;
  banner: string;
  banner_preview_hash: string;
  quick_bio: string;
  bio: string;
  newsletter: boolean;
  email_verify_key: string | null;
  password_change_key: string | null;
  password_change_at: Date | null;
  home_airport_id: number | null;
  home_airport_icao: string;
  pfp: string;
  pfp_preview_hash: string;
}

export interface pgUser {
  id: number;
  created_at: Date;
  username: string;
  status: 'unverified' | 'banned' | 'normal' | 'moderator';
  banner: string;
  banner_preview_hash: string | null;
  banner_storage_version: 1 | 2;
  quick_bio: string;
  bio: string;
  home_airport_id: number | null;
  home_airport_icao: string | null;
  home_airport_name: string | null;
  pfp: string | null;
  pfp_preview_hash: string | null;
  pfp_storage_version: 1 | 2;
  id_mdb?: string;
}
