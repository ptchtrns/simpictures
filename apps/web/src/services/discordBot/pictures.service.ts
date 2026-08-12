import 'server-only';

import {
  generatePfpUrl,
  generatePictureUrl,
  getPictureTitle,
  type PictureQueueStatus,
} from '@simpictures/shared';
import { ok, err } from '@/lib/utils/result';
import { getConfig } from '@/lib/config';
import {
  selectPictureForDiscordBot,
  selectIsEscalated,
  selectHasUnresolvedCustomFields,
  selectPriorAcceptRejectScreenings,
  updatePictureDiscordQueueMessageId,
  updatePictureDiscordQueueThreadUrl,
  updatePictureDiscordHighlightThreadUrl,
  updatePictureDiscordHighlightMessageId,
} from '@/db/queries/pictures';

type PictureForDiscordBot = NonNullable<
  Awaited<ReturnType<typeof selectPictureForDiscordBot>>
>;

/*
 * Which screening step the picture is waiting on. Derived here rather than sent
 * with the SQS message so the queue embed always reflects the current state,
 * whichever service triggered the update.
 */
async function getQueueStatus(
  row: PictureForDiscordBot,
): Promise<PictureQueueStatus> {
  if (row.status === 'accepted') return 'accepted';
  if (row.status === 'rejected') return 'rejected';

  // An admin has to resolve these before anyone can decide.
  if (await selectHasUnresolvedCustomFields(row.id))
    return 'awaiting_custom_field_screening';

  if (await selectIsEscalated(row.id)) return 'awaiting_escalated_screening';

  // A queued picture holds only non-final decisions, so any accept/reject row
  // means one screener already had their say.
  const priorDecisions = await selectPriorAcceptRejectScreenings(row.id);
  if (priorDecisions.length > 0) return 'awaiting_second_opinion';

  return 'awaiting_screening';
}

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
    submittedAt: row.queuedAt ?? row.createdAt,
    previewUrl: `${config.NEXT_PUBLIC_BASE_URL}/picture/preview/${row.previewUuid}`,
    pictureUrl: `${config.NEXT_PUBLIC_BASE_URL}/picture/${row.id}`,
    authorUsername: row.username,
    authorUrl: `${config.NEXT_PUBLIC_BASE_URL}/member/${row.username}`,
    authorPfp: generatePfpUrl(row.pfp, row.pfpStorageVersion as 1 | 2, 'small'),
    moderatorUsername: row.moderatorUsername,
    screeningMessage: row.screeningMessage,
    isPublished: row.status === 'accepted',
    queueStatus: await getQueueStatus(row),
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
