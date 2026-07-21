export interface UserConnection {
  provider: string;
  providerUserId: string;
  username: string | null;
  createdAt: Date;
}
