export default interface CheckAuth {
  id: number;
  username: string;
  quick_bio: string;
  email: string;
  created_at: Date;
  pfp: string;
  pfp_preview_hash: string;
  banner: string;
  banner_preview_hash: string;
  status: "unverified" | "banned" | "normal" | "moderator";
  changelog_viewed: boolean;
}
