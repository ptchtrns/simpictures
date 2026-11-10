import 'server-only';

import getDistanceBetweenAirports from '@/lib/utils/distance';
import type { ScreeningMetadataPayload } from '@/schemas/pictureScreener.schema';
import {
  updatePictureScreeningMetadata,
  deleteAddonPictureRelations,
  insertAddonPictureId,
} from '@/db/queries/pictures';

/*
 * Writes the metadata as the screener left it. Runs before the screening is
 * recorded, so a vote that does not decide the picture keeps the screener's
 * corrections for the next one. Clears the uploader-typed aircraft and
 * airline, which the payload has replaced with catalog IDs or nothing.
 */
export async function saveScreeningMetadata({
  picture,
  aircraft,
  aircraftReg,
  airline,
  departure,
  arrival,
  flightNumber,
  callsign,
  blockTime,
  category,
  subcategory,
  locationAirport,
  customLocation,
  addons,
  description,
}: ScreeningMetadataPayload) {
  const distance =
    departure && arrival
      ? await getDistanceBetweenAirports(departure, arrival)
      : 0;

  await updatePictureScreeningMetadata(picture, {
    description: description ?? '',
    callsign: callsign ?? null,
    flightNumber: flightNumber ?? null,
    category,
    subcategory,
    locationString: customLocation ?? null,
    locationAirportId: locationAirport ?? null,
    flightTime: blockTime ? parseInt(blockTime as string, 10) : null,
    airlineId: airline ?? null,
    airlineString: null,
    departureAirportId: departure ?? null,
    arrivalAirportId: arrival ?? null,
    aircraftAddonId: aircraft ?? null,
    aircraftString: null,
    aircraftRegistration: aircraftReg ?? null,
    flightDistance: distance,
  });

  // Addons are a separate relation, so the update above does not cover them.
  await deleteAddonPictureRelations(picture);
  for (const addon of addons) {
    await insertAddonPictureId(picture, addon);
  }
}
