import 'server-only';

import getDistanceBetweenAirports from '@/lib/utils/distance';
import auditLogger from '@/services/auditLogger.service';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import type {
  PictureDraftPayload,
  PictureQueuePayload,
} from '@/schemas/pictureUpload.schema';
import type { SessionUserRow } from '@/db/queries/sessions';
import { ok, err } from '@/lib/utils/result';
import {
  selectPictureById,
  updatePictureMetadata,
  deleteAddonPictureRelations,
  insertAddonPictureString,
  insertAddonPictureId,
  type UpdatePictureMetadataValues,
} from '@/db/queries/pictures';

async function syncAddons(pictureId: number, addons: (string | number)[] = []) {
  await deleteAddonPictureRelations(pictureId);
  for (const addon of addons) {
    if (typeof addon === 'string')
      await insertAddonPictureString(pictureId, addon);
    if (typeof addon === 'number') await insertAddonPictureId(pictureId, addon);
  }
}

async function toMetadataValues(
  payload: PictureDraftPayload | PictureQueuePayload,
): Promise<UpdatePictureMetadataValues> {
  const distance =
    payload.departure && payload.arrival
      ? await getDistanceBetweenAirports(payload.departure, payload.arrival)
      : 0;

  return {
    flightsimId: payload.flightsim ?? null,
    category: payload.category ?? null,
    subcategory: payload.subcategory ?? null,
    callsign: payload.callsign || null,
    locationString: payload.customLocation ?? null,
    locationAirportId: payload.locationAirport ?? null,
    airlineId: typeof payload.airline === 'number' ? payload.airline : null,
    airlineString: typeof payload.airline === 'string' ? payload.airline : null,
    aircraftId: typeof payload.aircraft === 'number' ? payload.aircraft : null,
    aircraftString:
      typeof payload.aircraft === 'string' ? payload.aircraft : null,
    aircraftRegistration: payload.aircraftReg || null,
    flightTime: payload.blockTime ? parseInt(payload.blockTime, 10) : null,
    flightDistance: distance,
    flightNumber: payload.flightNumber || null,
    departureAirportId: payload.departure ?? null,
    arrivalAirportId: payload.arrival ?? null,
    description: payload.description ?? '',
    usageOutside: payload.license === 'CC BY-ND 4.0',
    license: payload.license ?? null,
  };
}

export async function savePictureDraft(
  id: number,
  payload: PictureDraftPayload,
  user: SessionUserRow,
) {
  const picture = await selectPictureById(id);

  if (!picture) return err({ reason: 'PictureNotFound' as const });
  if (picture.userId !== user.id) return err({ reason: 'Forbidden' as const });
  if (picture.screeningStatus !== 'draft') {
    return err({ reason: 'NotEditable' as const });
  }

  await updatePictureMetadata(id, await toMetadataValues(payload));
  await syncAddons(id, payload.addons);

  return ok(undefined);
}

export async function submitPictureToQueue(
  id: number,
  payload: PictureQueuePayload,
  user: SessionUserRow,
) {
  const picture = await selectPictureById(id);

  if (!picture) return err({ reason: 'PictureNotFound' as const });
  if (picture.userId !== user.id) return err({ reason: 'Forbidden' as const });
  if (picture.screeningStatus !== 'draft') {
    return err({ reason: 'NotEditable' as const });
  }

  await updatePictureMetadata(id, {
    ...(await toMetadataValues(payload)),
    screeningStatus: 'queued',
  });
  await syncAddons(id, payload.addons);

  await auditLogger({
    action: 'picture.submit',
    targetType: 'picture',
    targetId: id,
    actorId: user.id,
    metadata: {
      authorId: user.id,
      authorUsername: user.username,
      previewUuid: picture.previewUuid as string,
    },
  });

  await sendDiscordMessage({ type: 'queue_create', pictureId: id });

  return ok(undefined);
}
