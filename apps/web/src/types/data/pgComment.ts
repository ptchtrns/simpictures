export interface pgComment {
  id: number;
  createdAt: Date;
  updatedAt: Date | null;
  userUsername: string;
  userId: number;
  userPfp: string | null;
  userPfpPreviewHash: string | null;
  userPfpStorageVersion: 1 | 2;
  userBanned: boolean;
  isReply: boolean;
  content: string;
  isDeleted: boolean;
  isLiked: boolean;
  replyCount: number;
  likeCount: number;
  replyTo?: number;
  originalReplyTo?: number;
  reply?: pgComment;
}
