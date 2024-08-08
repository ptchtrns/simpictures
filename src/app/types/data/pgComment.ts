export interface pgComment {
  id: number;
  created_at: Date;
  updated_at: Date | null;
  user_username: string;
  user_id: number;
  user_pfp: string;
  user_pfp_preview_hash: string;
  is_reply: boolean;
  content: string;
  is_deleted: boolean;
  is_liked: boolean;
  like_count: number;
  reply_to?: number;
  original_reply_to?: number;
}