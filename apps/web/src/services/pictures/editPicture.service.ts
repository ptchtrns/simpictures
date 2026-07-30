import 'server-only';

import getDistanceBetweenAirports from '@/lib/utils/distance';
import auditLogger from '@/services/auditLogger.service';
import { requestPresignedUrl } from '@/services/presignedUrl.service';
import { PictureSubmitPayload } from '@/schemas/picture.schema';
import type { SessionUserRow } from '@/db/queries/sessions';
import { ok, err } from '@/lib/utils/result';
import { getConfig } from '@/lib/config';
import {
  insertPicture,
  insertAddonPictureString,
  insertAddonPictureId,
} from '@/db/queries/pictures';
import { selectUserSubmissionQuota } from '@/db/queries/users';

export async function uploadPicture(
  payload: PictureSubmitPayload,
  user: SessionUserRow,
) {
  const [configError] = getConfig();
  if (configError) return err({ reason: 'Config' as const });

  const {
    imageMimeType,
    flightsim,
    category,
    aircraft,
    aircraftReg,
    airline,
    departure,
    arrival,
    flightNumber,
    callsign,
    blockTime,
    subcategory,
    locationAirport,
    customLocation,
    addons,
    description,
    license,
    aspectRatio,
    crop,
  } = payload;

  const quota = await selectUserSubmissionQuota(user.id);
  if (!quota || quota.current >= quota.limit) {
    return err({ reason: 'Quota' });
  }

  const [presignedError, presignedData] = await requestPresignedUrl({
    imageMimeType,
    crop,
    imageType: 'picture',
    user,
  });

  if (presignedError) return err({ reason: 'PresignedUrl' });

  const { uuid: imageUuid, presignedUrl, fields } = presignedData;

  console.log(
    'A picture is being uploaded. To invoke image processing lambda function, you can use the following command:',
    `pnpm --filter image-process invoke --key pictures/v2/${imageUuid}.jpg`,
  );

  const distance: number =
    departure && arrival
      ? await getDistanceBetweenAirports(departure, arrival)
      : 0;

  const picture = await insertPicture({
    userId: user.id,
    usageOutside: license === 'CC BY-ND 4.0',
    flightsimId: flightsim,
    category: category,
    callsign: callsign ?? null,
    locationString: customLocation ?? null,
    locationAirportId: locationAirport ?? null,
    subcategory: subcategory,
    airlineId: typeof airline === 'number' ? airline : null,
    airlineString: typeof airline === 'string' ? airline : null,
    aircraftId: typeof aircraft === 'number' ? aircraft : null,
    aircraftString: typeof aircraft === 'string' ? aircraft : null,
    aircraftRegistration: aircraftReg ?? null,
    flightTime: blockTime ? parseInt(blockTime, 10) : null,
    flightDistance: distance,
    flightNumber: flightNumber ?? null,
    departureAirportId: departure ?? null,
    arrivalAirportId: arrival ?? null,
    image: imageUuid,
    description: description ?? '',
    storageVersion: 2,
    screeningStatus: 'processing',
    aspectRatio: aspectRatio ?? null,
    license: license ?? null,
  });

  for (const addon of addons) {
    if (typeof addon === 'string')
      await insertAddonPictureString(picture.id, addon);
    if (typeof addon === 'number')
      await insertAddonPictureId(picture.id, addon);
  }

  await auditLogger({
    action: 'picture.upload',
    targetType: 'picture',
    targetId: picture.id,
    actorId: user.id,
    metadata: {
      authorId: user.id,
      authorUsername: user.username,
      previewUuid: picture.previewUuid as string,
    },
  });

  return ok({
    previewUuid: picture.previewUuid as string,
    presignedUrl,
    fields,
  });
}
