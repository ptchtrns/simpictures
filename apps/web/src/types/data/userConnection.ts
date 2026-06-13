export interface UserConnection {
  provider: string;
  providerUserId: number;
  username: string | null;
  createdAt: Date;
}
