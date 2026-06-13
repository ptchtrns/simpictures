export interface pgComment {
  id: number;
  created_at: Date;
  updated_at: Date | null;
  user_username: string;
  user_id: number;
  user_pfp: string | null;
  user_pfp_preview_hash: string | null;
  user_pfp_storage_version: 1 | 2;
  user_status: string;
  is_reply: boolean;
  content: string;
  is_deleted: boolean;
  is_liked: boolean;
  reply_count: number;
  like_count: number;
  reply_to?: number;
  original_reply_to?: number;
  reply?: pgComment;
}
