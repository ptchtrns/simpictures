import type { PictureQueueStatus } from '@simpictures/shared';
import { apiGet, apiPost } from '../api/client';

export interface PictureDetails {
  pictureId: number;
  title: string;
  description: string;
  image: string;
  accentColor: string;
  submittedAt: Date;
  previewUrl: string;
  pictureUrl: string;
  authorUsername: string;
  authorUrl: string;
  authorPfp: string;
  moderatorUsername: string | null;
  screeningMessage: string | null;
  isPublished: boolean;
  queueStatus: PictureQueueStatus;
  discordMessageId: string | null;
  discordHighlightMessageId: string | null;
}

type PictureDetailsResponse = Omit<PictureDetails, 'submittedAt'> & {
  submittedAt: string;
};

export async function getPictureDetails(
  id: number,
): Promise<PictureDetails | null> {
  const data = await apiGet<PictureDetailsResponse>(
    `/api/v1/discord/pictures/${id}`,
  );
  if (!data) return null;

  return { ...data, submittedAt: new Date(data.submittedAt) };
}

export async function updateDiscordQueueMessageId(
  pictureId: number,
  messageId: string | null,
): Promise<void> {
  await apiPost(`/api/v1/discord/pictures/${pictureId}/queue-message`, {
    discordQueueMessageId: messageId,
  });
}

export async function updateDiscordQueueThreadUrl(
  pictureId: number,
  threadUrl: string | null,
): Promise<void> {
  await apiPost(`/api/v1/discord/pictures/${pictureId}/queue-thread`, {
    discordQueueThreadUrl: threadUrl,
  });
}

export async function updateDiscordHighlightThreadUrl(
  pictureId: number,
  threadUrl: string | null,
): Promise<void> {
  await apiPost(`/api/v1/discord/pictures/${pictureId}/highlight-thread`, {
    discordHighlightThreadUrl: threadUrl,
  });
}

export async function updateDiscordHighlightMessageId(
  pictureId: number,
  messageId: string | null,
): Promise<void> {
  await apiPost(`/api/v1/discord/pictures/${pictureId}/highlight-message`, {
    discordHighlightMessageId: messageId,
  });
}
