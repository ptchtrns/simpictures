import 'server-only';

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

export default async function editSubmission(
  payload: EditSubmissionPayload,
  user: SessionUser,
) {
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

  return ok(undefined);
}
