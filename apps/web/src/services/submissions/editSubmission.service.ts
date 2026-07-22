import 'server-only';

import discordLogger from '@/services/discordLogger.service';
import { getConfig } from '@/lib/config';
import { ok, err } from '@/lib/utils/result';
import type { EditSubmissionPayload } from '@/schemas/picture.schema';
import type SessionUser from '@/types/SessionUser';
import {
  selectPictureById,
  updatePictureEditSubmission,
  deleteAddonPictureRelations,
  insertAddonPictureId,
  insertPictureScreening,
} from '@/db/queries/pictures';
import { selectMember } from '@/db/queries/users';

export default async function editSubmission(
  payload: EditSubmissionPayload,
  user: SessionUser,
) {
  const [configError, config] = getConfig();
  if (configError) return err({ reason: 'Config' as const });

  const {
    picture,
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
    screenerNotes,
  } = payload;

  const pictureObject = await selectPictureById(picture);
  if (!pictureObject) return err({ reason: 'PictureNotFound' as const });

  const authorObject = await selectMember({ id: pictureObject.userId });

  await insertPictureScreening(
    picture,
    user.id,
    'edit',
    null,
    screenerNotes ?? '',
    false,
  );

  await updatePictureEditSubmission(picture, {
    description: description ?? '',
    callsign: callsign ?? null,
    flightNumber: flightNumber ?? null,
    locationPrefix: subcategory,
    locationString: customLocation ?? null,
    locationAirportId: locationAirport ?? null,
    flightTime: blockTime ? parseInt(blockTime as string, 10) : null,
    airlineId: airline ?? null,
    ...(airline == null && { airlineString: null }),
    departureAirportId: departure ?? null,
    arrivalAirportId: arrival ?? null,
    aircraftId: aircraft ?? null,
    ...(aircraft == null && { aircraftString: null }),
    aircraftRegistration: aircraftReg ?? null,
    notes: screenerNotes ?? '',
  });

  await deleteAddonPictureRelations(picture);
  for (const addon of addons) {
    await insertAddonPictureId(picture, Number(addon));
  }

  await discordLogger(
    'Picture edited',
    `[${user.username}](${config.NEXT_PUBLIC_BASE_URL}/member/${user.username}) edited [submission](${config.NEXT_PUBLIC_BASE_URL}/picture/preview/${pictureObject.previewUuid}) by [${authorObject?.username}](${config.NEXT_PUBLIC_BASE_URL}/member/${authorObject?.username})`,
  );

  return ok(undefined);
}
