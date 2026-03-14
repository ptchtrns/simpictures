export interface DiscordPictureDto {
  pictureId: number;
  pictureUrl: string;
  authorUrl: string;
  authorUsername: string;
  authorPfp: string;
  title: string;
  description: string;
  image: string;
  accentColor: string;
  submittedAt: Date;
  previewUrl: string;
  moderatorUsername: string | null;
  moderationMessage: string | null;
  isPublished: boolean;
  discordMessageId: string | null;
}

export interface DiscordLogDto {
  title: string;
  message: string;
  environment?: string;
}
