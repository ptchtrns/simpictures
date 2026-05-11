export interface UserConnection {
  provider: string;
  provider_user_id: number;
  username: string | null;
  created_at: Date;
}
