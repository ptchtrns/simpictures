import 'server-only';

import {
  generatePfpUrl,
  generatePictureUrl,
  getPictureTitle,
} from '@simpictures/shared';
import { ok, err } from '@/lib/utils/result';
import { getConfig } from '@/lib/config';
import {
  selectPictureForDiscordBot,
  updatePictureDiscordQueueMessageId,
  updatePictureDiscordQueueThreadUrl,
  updatePictureDiscordHighlightThreadUrl,
  updatePictureDiscordHighlightMessageId,
} from '@/db/queries/pictures';

export async function getPictureDetailsForDiscordBot(id: number) {
  const [configError, config] = getConfig();
  if (configError) return err({ reason: 'Config' as const });

  const row = await selectPictureForDiscordBot(id);
  if (!row?.image) return err({ reason: 'PictureNotFound' as const });

  const title = getPictureTitle({
    category: row.category,
    subcategory: row.subcategory,
    locationPrefix: row.locationPrefix,
    aircraftName: row.aircraftName,
    locationAirportIcao: row.locationAirportIcao,
    locationString: row.locationString,
    flightsimName: row.flightsimName,
    username: row.username,
  });

  return ok({
    pictureId: row.id,
    title,
    description: row.description,
    image: generatePictureUrl(row.storageVersion as 1 | 2, row.image, 'full'),
    accentColor: row.accentColor,
    submittedAt: row.createdAt,
    previewUrl: `${config.NEXT_PUBLIC_BASE_URL}/picture/preview/${row.previewUuid}`,
    pictureUrl: `${config.NEXT_PUBLIC_BASE_URL}/picture/${row.id}`,
    authorUsername: row.username,
    authorUrl: `${config.NEXT_PUBLIC_BASE_URL}/member/${row.username}`,
    authorPfp: generatePfpUrl(row.pfp, row.pfpStorageVersion as 1 | 2, 'small'),
    moderatorUsername: row.moderatorUsername,
    screeningMessage: row.screeningMessage,
    isPublished: row.status === 'accepted',
    discordMessageId: row.discordQueueMessageId,
    discordHighlightMessageId: row.discordHighlightMessageId,
  });
}

export async function setPictureDiscordQueueMessageId(
  id: number,
  discordQueueMessageId: string | null,
) {
  await updatePictureDiscordQueueMessageId(id, discordQueueMessageId);
  return ok(undefined);
}

export async function setPictureDiscordQueueThreadUrl(
  id: number,
  discordQueueThreadUrl: string | null,
) {
  await updatePictureDiscordQueueThreadUrl(id, discordQueueThreadUrl);
  return ok(undefined);
}

export async function setPictureDiscordHighlightThreadUrl(
  id: number,
  discordHighlightThreadUrl: string | null,
) {
  await updatePictureDiscordHighlightThreadUrl(id, discordHighlightThreadUrl);
  return ok(undefined);
}

export async function setPictureDiscordHighlightMessageId(
  id: number,
  discordHighlightMessageId: string | null,
) {
  await updatePictureDiscordHighlightMessageId(id, discordHighlightMessageId);
  return ok(undefined);
}
